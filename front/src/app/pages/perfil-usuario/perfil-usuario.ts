import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { Modal } from '../../shared/modal/modal';
import { Usuario } from '../../models/usuario';
import { Publicacion } from '../../models/publicacion';
import { UsuariosService } from '../../services/usuarios.service';
import { PublicacionesService } from '../../services/publicaciones.service';
import { SesionService } from '../../services/sesion.service';
import { mensajeDeError } from '../../services/mensaje-error';
import { EdadPipe } from '../../pipes/edad.pipe';
import { ImagenRespaldoDirective } from '../../directivas/imagen-respaldo.directive';

const CANTIDAD_ULTIMAS = 3;

@Component({
  selector: 'app-perfil-usuario',
  imports: [DatePipe, RouterLink, PublicacionCard, Modal, EdadPipe, ImagenRespaldoDirective],
  templateUrl: './perfil-usuario.html',
  styleUrl: './perfil-usuario.scss',
})
export class PerfilUsuario implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly usuariosService = inject(UsuariosService);
  private readonly publicacionesService = inject(PublicacionesService);
  readonly sesion = inject(SesionService);

  usuario = signal<Usuario | null>(null);
  ultimas = signal<Publicacion[]>([]);
  totalPublicaciones = signal(0);
  cargando = signal(true);
  error = signal<string | null>(null);
  aviso = signal<string | null>(null);
  procesando = signal<string | null>(null);
  aEliminar = signal<Publicacion | null>(null);
  eliminando = signal(false);

  esAdmin = computed(() => this.sesion.usuario()?.perfil === 'administrador');

  private suscripcion?: Subscription;
  private temporizadorAviso?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.suscripcion = this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (!id) return;
      if (id === this.sesion.usuario()?._id) {
        this.router.navigate(['/mi-perfil']);
        return;
      }
      this.cargarPerfil(id);
    });
  }

  ngOnDestroy(): void {
    this.suscripcion?.unsubscribe();
    clearTimeout(this.temporizadorAviso);
  }

  alternarMeGusta(publicacion: Publicacion): void {
    const usuario = this.sesion.usuario();
    if (!usuario || this.procesando()) return;

    const yaDado = publicacion.meGusta.includes(usuario._id);
    const pedido = yaDado
      ? this.publicacionesService.quitarMeGusta(publicacion._id)
      : this.publicacionesService.darMeGusta(publicacion._id);

    this.procesando.set(publicacion._id);
    pedido.subscribe({
      next: (actualizada) => {
        this.ultimas.update((lista) =>
          lista.map((p) =>
            p._id === actualizada._id ? { ...actualizada, cantidadComentarios: p.cantidadComentarios } : p,
          ),
        );
        this.procesando.set(null);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error));
        this.procesando.set(null);
      },
    });
  }

  pedirEliminar(publicacion: Publicacion): void {
    this.aEliminar.set(publicacion);
  }

  cancelarEliminar(): void {
    if (this.eliminando()) return;
    this.aEliminar.set(null);
  }

  confirmarEliminar(): void {
    const publicacion = this.aEliminar();
    if (!publicacion) return;

    this.eliminando.set(true);
    this.publicacionesService.eliminar(publicacion._id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.cargarPublicaciones(publicacion.autor._id);
        this.mostrarAviso('Publicación eliminada.');
      },
      error: (error: HttpErrorResponse) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.error.set(mensajeDeError(error));
      },
    });
  }

  private cargarPerfil(id: string): void {
    this.cargando.set(true);
    this.error.set(null);
    this.usuario.set(null);
    this.ultimas.set([]);

    this.usuariosService.verPerfil(id).subscribe({
      next: (usuario) => {
        this.usuario.set(usuario);
        this.cargarPublicaciones(usuario._id);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error));
        this.cargando.set(false);
      },
    });
  }

  private cargarPublicaciones(autor: string): void {
    this.publicacionesService.listar({ autor, limit: CANTIDAD_ULTIMAS }).subscribe({
      next: (respuesta) => {
        this.ultimas.set(respuesta.publicaciones);
        this.totalPublicaciones.set(respuesta.total);
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error));
        this.cargando.set(false);
      },
    });
  }

  private mostrarAviso(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.temporizadorAviso);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 3000);
  }
}