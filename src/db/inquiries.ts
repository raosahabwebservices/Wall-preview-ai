import { db } from './index.ts';
import { inquiries } from './schema.ts';
import { eq, desc } from 'drizzle-orm';

export interface InquiryData {
  id: string;
  userUid?: string | null;
  name: string;
  phone: string;
  wallSize?: string | null;
  message?: string | null;
  materialSummary?: string | null;
}

export async function saveInquiry(data: InquiryData) {
  try {
    const result = await db.insert(inquiries)
      .values({
        id: data.id,
        userUid: data.userUid || null,
        name: data.name,
        phone: data.phone,
        wallSize: data.wallSize || null,
        message: data.message || null,
        materialSummary: data.materialSummary || null,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.warn("Database save inquiry fallback (Cloud SQL not connected):", error);
    return { ...data, createdAt: new Date() };
  }
}

export async function getUserInquiries(userUid: string) {
  try {
    return await db.select()
      .from(inquiries)
      .where(eq(inquiries.userUid, userUid))
      .orderBy(desc(inquiries.createdAt));
  } catch (error) {
    console.warn("Database get inquiries fallback (Cloud SQL not connected):", error);
    return [];
  }
}

export async function getAllInquiries() {
  try {
    return await db.select()
      .from(inquiries)
      .orderBy(desc(inquiries.createdAt));
  } catch (error) {
    console.warn("Database get all inquiries fallback (Cloud SQL not connected):", error);
    return [];
  }
}
