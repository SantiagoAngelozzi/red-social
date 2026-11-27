import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Actividad, ActividadSchema } from './schemas/actividad.schema.js';
import { ActividadService } from './actividad.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Actividad.name, schema: ActividadSchema }])],
  providers: [ActividadService],
  exports: [ActividadService],
})
export class ActividadModule {}