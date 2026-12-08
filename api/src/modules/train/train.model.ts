import { db } from "../../config/db.ts";

export interface Train {
  _id: string;
  operatorId: string;
  code: string;
  name: string;
  totalSeats: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

 
export const trainCollection = db.collection<Train>('trains')