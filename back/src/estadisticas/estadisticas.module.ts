import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EstadisticasController } from './estadisticas.controller.js';
import { EstadisticasService } from './estadisticas.service.js';
import { Publicacion, PublicacionSchema } from '../publicaciones/schemas/publicacion.schema.js';
import { Comentario, ComentarioSchema } from '../comentarios/schemas/comentario.schema.js';
import { Usuario, UsuarioSchema } from '../usuarios/schemas/usuario.schema.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { Actividad, ActividadSchema } from '../actividad/schemas/actividad.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
      { name: Comentario.name, schema: ComentarioSchema },
      { name: Usuario.name, schema: UsuarioSchema },
      { name: Actividad.name, schema: ActividadSchema },
    ]),
    UsuariosModule,
  ],
  controllers: [EstadisticasController],
  providers: [EstadisticasService],
})
export class EstadisticasModule {}