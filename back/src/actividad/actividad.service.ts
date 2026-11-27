import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Actividad } from './schemas/actividad.schema.js';
import type { TipoActividad } from './schemas/actividad.schema.js';

@Injectable()
export class ActividadService {
  constructor(@InjectModel(Actividad.name) private readonly actividadModel: Model<Actividad>) {}

  async registrar(tipo: TipoActividad, usuario: Types.ObjectId, destino: Types.ObjectId | null = null) {
    await this.actividadModel.create({ tipo, usuario, destino });
  }
}