import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { PublicacionCard } from '../../components/publicacion-card/publicacion-card';
import { CrearPublicacion } from '../../components/crear-publicacion/crear-publicacion';
import { Modal } from '../../shared/modal/modal';
import { ScrollInfinitoDirective } from '../../directivas/scroll-infinito.directive';
import { OrdenPublicaciones, Publicacion } from '../../models/publicacion';
import { PublicacionesService } from '../../services/publicaciones.service';
import { SesionService } from '../../services/sesion.service';
import { mensajeDeError } from '../../services/mensaje-error';

const POR_TANDA = 10;

@Component({
  selector: 'app-publicaciones',
  imports: [PublicacionCard, CrearPublicacion, Modal, ScrollInfinitoDirective],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.scss',
})
export class Publicaciones implements OnInit, OnDestroy {
  private readonly publicacionesService = inject(PublicacionesService);
  readonly sesion = inject(SesionService);

  publicaciones = signal<Publicacion[]>([]);
  total = signal(0);
  orden = signal<OrdenPublicaciones>('fecha');
  cargando = signal(false);
  cargandoMas = signal(false);
  error = signal<string | null>(null);
  aviso = signal<string | null>(null);
  procesando = signal<string | null>(null);

  aEliminar = signal<Publicacion | null>(null);
  eliminando = signal(false);

  hayMas = computed(() => this.publicaciones().length < this.total());
  esAdmin = computed(() => this.sesion.usuario()?.perfil === 'administrador');

  private temporizadorAviso?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    clearTimeout(this.temporizadorAviso);
  }

  cambiarOrden(orden: OrdenPublicaciones): void {
    if (orden === this.orden()) return;
    this.orden.set(orden);
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.publicacionesService.listar({ orden: this.orden(), offset: 0, limit: POR_TANDA }).subscribe({
      next: (respuesta) => {
        this.publicaciones.set(respuesta.publicaciones);
        this.total.set(respuesta.total);
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error));
        this.cargando.set(false);
      },
    });
  }

  cargarMas(): void {
    if (this.cargando() || this.cargandoMas() || !this.hayMas()) return;

    this.cargandoMas.set(true);
    const offset = this.publicaciones().length;

    this.publicacionesService.listar({ orden: this.orden(), offset, limit: POR_TANDA }).subscribe({
      next: (respuesta) => {
        this.publicaciones.update((lista) => {
          const ids = new Set(lista.map((p) => p._id));
          return [...lista, ...respuesta.publicaciones.filter((p) => !ids.has(p._id))];
        });
        this.total.set(respuesta.total);
        this.cargandoMas.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(mensajeDeError(error));
        this.cargandoMas.set(false);
      },
    });
  }

  alPublicar(): void {
    this.orden.set('fecha');
    this.cargar();
    this.mostrarAviso('Publicación creada.');
  }

  alternarMeGusta(publicacion: Publicacion): void {
    const usuario = this.sesion.usuario();
    if (!usuario || this.procesando()) return;

    const yaDado = publicacion.meGusta.includes(usuario._id);
    const pedido = yaDado
      ? this.publicacionesService.quitarMeGusta(publicacion._id)
      : this.publicacionesService.darMeGusta(publicacion._id);

    this.procesando.set(publicacion._id);
    this.error.set(null);

    pedido.subscribe({
      next: (actualizada) => {
        this.publicaciones.update((lista) =>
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
        this.publicaciones.update((lista) => lista.filter((p) => p._id !== publicacion._id));
        this.total.update((total) => total - 1);
        this.mostrarAviso('Publicación eliminada.');
      },
      error: (error: HttpErrorResponse) => {
        this.eliminando.set(false);
        this.aEliminar.set(null);
        this.error.set(mensajeDeError(error));
      },
    });
  }

  private mostrarAviso(texto: string): void {
    this.aviso.set(texto);
    clearTimeout(this.temporizadorAviso);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 3000);
  }
}