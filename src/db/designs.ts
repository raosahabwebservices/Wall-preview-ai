import { db } from './index.ts';
import { designs } from './schema.ts';
import { eq, desc, and } from 'drizzle-orm';

export interface DesignData {
  id: string;
  userUid: string;
  title: string;
  previewUrl: string;
  roomImageUrl?: string | null;
  layers: string; // JSON string
}

export async function saveDesign(data: DesignData) {
  try {
    const result = await db.insert(designs)
      .values({
        id: data.id,
        userUid: data.userUid,
        title: data.title,
        previewUrl: data.previewUrl,
        roomImageUrl: data.roomImageUrl || null,
        layers: data.layers,
      })
      .onConflictDoUpdate({
        target: designs.id,
        set: {
          title: data.title,
          previewUrl: data.previewUrl,
          roomImageUrl: data.roomImageUrl || null,
          layers: data.layers,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.warn("Database save design fallback (Cloud SQL not connected):", error);
    return { ...data, createdAt: new Date() };
  }
}

export async function getUserDesigns(userUid: string) {
  try {
    return await db.select()
      .from(designs)
      .where(eq(designs.userUid, userUid))
      .orderBy(desc(designs.createdAt));
  } catch (error) {
    console.warn("Database get user designs fallback (Cloud SQL not connected):", error);
    return [];
  }
}

export async function getAllDesigns() {
  try {
    return await db.select()
      .from(designs)
      .orderBy(desc(designs.createdAt));
  } catch (error) {
    console.warn("Database get all designs fallback (Cloud SQL not connected):", error);
    return [];
  }
}

export async function deleteDesign(id: string, userUid: string) {
  try {
    const result = await db.delete(designs)
      .where(and(eq(designs.id, id), eq(designs.userUid, userUid)))
      .returning();
    return result[0] || null;
  } catch (error) {
    console.warn("Database delete design fallback (Cloud SQL not connected):", error);
    return { id, userUid };
  }
}
