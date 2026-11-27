import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type TipoActividad = 'login' | 'visitaPerfil' | 'meGusta';

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class Actividad {
  @Prop({ type: String, enum: ['login', 'visitaPerfil', 'meGusta'], required: true })
  tipo: TipoActividad;

  @Prop({ type: Types.ObjectId, ref: 'Usuario', required: true })
  usuario: Types.ObjectId;

  @Prop({ type: Types.ObjectId, default: null })
  destino: Types.ObjectId | null;
}

export type ActividadDocument = HydratedDocument<Actividad>;
export const ActividadSchema = SchemaFactory.createForClass(Actividad);
ActividadSchema.index({ tipo: 1, createdAt: 1 });