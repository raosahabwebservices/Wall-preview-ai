import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { requireAuth, optionalAuth, AuthRequest } from "./src/middleware/auth.ts";
import { securityHeaders, rateLimiter, requireRole } from "./src/middleware/security.ts";
import { getOrCreateUser } from "./src/db/users.ts";
import { saveDesign, getUserDesigns, deleteDesign, getAllDesigns } from "./src/db/designs.ts";
import { saveInquiry, getUserInquiries, getAllInquiries } from "./src/db/inquiries.ts";
import {
  registerUser,
  loginUser,
  getUserByToken,
  logoutToken,
  syncGoogleUser,
  updateUserPhoneByToken,
  consumeUserPreviewByToken,
  activateUserSubscriptionByToken,
  adminApproveUserSubscription,
  adminUpdateUserQuota,
  getAllStoredUsers,
  verifyAdminCredentials,
  uploadUserPdfByToken,
  updateShopProfileByToken,
  resetUserPassword,
  addCatalogueByToken,
  getShowroomByUid
} from "./src/lib/auth-service.ts";
import crypto from "crypto";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(securityHeaders);
app.use(express.json({ limit: "50mb" }));

// Rate limiters for production security
const apiLimiter = rateLimiter(15 * 60 * 1000, 100, 'api');
const authLimiter = rateLimiter(15 * 60 * 1000, 10, 'auth');
const aiLimiter = rateLimiter(60 * 1000, 20, 'ai');

app.use('/api/generate-preview', aiLimiter);
app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);

// Initialize Google Gen AI client server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function urlToBase64(url: string): Promise<string> {
  if (url.startsWith('data:')) {
    return url.replace(/^data:image\/[a-z]+;base64,/, '');
  }
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  return Buffer.from(buffer).toString('base64');
}

// API endpoint for AI wall preview generation
app.post("/api/generate-preview", async (req, res) => {
  try {
    const { wallImageBase64, maskBase64, material, layers, designScope } = req.body;

    if (!wallImageBase64 || (!material && (!layers || layers.length === 0))) {
      return res.status(400).json({
        success: false,
        error: "Missing wall image or material information.",
      });
    }

    // Check if Gemini API key is available
    if (!process.env.GEMINI_API_KEY) {
      console.warn("GEMINI_API_KEY is not set. Returning error.");
      return res.status(500).json({
        success: false,
        error: "AI service configuration missing. Please verify API key in settings.",
      });
    }

    const activeLayers = layers && layers.length > 0 ? layers : [{ material, area: designScope || 'Full Wall' }];

    const materialParts: any[] = [];
    const layerDescriptions: string[] = [];

    for (const layer of activeLayers) {
      const mat = layer.material;
      let matBase64 = "";
      if (mat.imageUrl) {
        try {
          matBase64 = await urlToBase64(mat.imageUrl);
        } catch (err) {
          console.warn("Could not fetch material image URL:", mat.imageUrl);
        }
      }
      if (matBase64) {
        materialParts.push({
          inlineData: {
            data: matBase64.replace(/^data:image\/[a-z]+;base64,/, ""),
            mimeType: "image/jpeg",
          },
        });
      }
      layerDescriptions.push(`- Material: "${mat.name}" (${mat.category}: ${mat.description}) assigned to area: [${layer.area}]`);
    }

    console.log("--- GEMINI MULTI-MATERIAL PREVIEW GENERATION DEBUG ---");
    console.log("Gemini model: gemini-3.1-flash-lite-image");
    console.log("Wall image received:", !!wallImageBase64);
    console.log("Active layers count:", activeLayers.length);

    const contents: any[] = [];

    // 1. Original room photo
    contents.push({
      inlineData: {
        data: wallImageBase64.replace(/^data:image\/[a-z]+;base64,/, ""),
        mimeType: "image/jpeg",
      },
    });

    // 2. Wall mask if provided
    if (maskBase64) {
      contents.push({
        inlineData: {
          data: maskBase64.replace(/^data:image\/[a-z]+;base64,/, ""),
          mimeType: "image/png",
        },
      });
    }

    // 3. Add all material reference sample images
    contents.push(...materialParts);

    // 4. Combination instruction prompt
    contents.push({
      text: `TASK:
You are an expert interior architectural visualizer. Modify the supplied room photograph by precisely identifying the BARE WALL and applying the selected interior decor materials onto that wall, while keeping ALL furniture and room contents 100% intact.

CRITICAL ARCHITECTURAL & INPAINTING RULES:
1. PRECISE WALL IDENTIFICATION & NATURAL INTEGRATION:
   - Carefully identify the bare vertical wall surface behind all room objects.
   - The decor materials must look REALISTICALLY INSTALLED on the real physical wall, adopting the room's natural lighting, window sunlight, ambient shadows, and perspective.
   - Do NOT paste the materials as a floating flat rectangle or sticker with artificial margins. Fill the identified wall surface edge-to-edge naturally.
   ${maskBase64 ? "- The user has supplied a wall mask (image part 2). The highlighted area defines the exact identified wall to modify." : ""}
2. PRESERVE ALL FURNITURE & OBJECTS:
   - Bed, headboard, mattress, bedsheet, pillows, nightstands, tables, wall art/picture frames, lamps, plants, doors, windows, ceiling, baseboards, and floor must remain 100% UNTOUCHED in the exact same place and appearance as the original photo.
   - The new wallpaper and vertical louvers MUST appear BEHIND furniture, as if installed on the real wall behind them.
   - Render natural contact shadows where furniture meets the new wall surface.
3. STRICTLY NO REPEATING, NO DUPLICATE GHOST OVERLAYS, NO TILING:
   - Render the complete wallpaper or decorative sheet design EXACTLY ONCE.
   - Strictly avoid duplicate ghost overlays, double exposures, or twin copies of the pattern.
   - NEVER repeat, tile, or duplicate the sample reference images in a grid across the wall!
   - NEVER paste catalog sheets, square thumbnails, labels, or product barcodes onto the wall.
   - Treat each sample image strictly as a design and material reference.
4. MAIN WALLPAPER / SURFACE = FULL CONTINUOUS COVERAGE:
   - The selected primary wallpaper/finish (e.g. wallpaper, marble, floral, or texture) must be applied as a single, continuous, seamless architectural wall covering spanning across the identified wall behind the furniture.
   - Match the room's natural perspective, ambient room lighting, ceiling cast-shadow, and floor baseboard.
5. LEFT & RIGHT CORNER LOUVERS = 3D VERTICAL FLUTED SLATS (ZERO WALLPAPER BURIAL ACROSS ALL SAMPLES):
   - This rule applies strictly and universally to EVERY sample selected (all wallpapers, marble slabs, UV PVC sheets, 3D floral designs, golden waves, botanicals, textures, acrylics, and custom uploads).
   - When louvers are selected, add vertical fluted acoustic louver panels on the sides (occupying 15-18% width on each side).
   - Render them as continuous floor-to-ceiling slender 3D vertical battens/slats with dimensional recess groove shadows and bevel highlights, matching the color and material finish of the louver sample.
   - ZERO COVERAGE / ZERO BURIAL: The wallpaper or decorative sheet design must NEVER be buried, covered, or hidden behind the louvers!
   - In whatever open space is available on the wall (e.g. between the louvers), scale and display the FULL wallpaper/sheet design and artwork completely from edge to edge so the entire design is 100% visible and uncropped. The louvers cleanly frame the wallpaper.
6. NO TEXT OR WORDS ON IMAGE:
   - Do NOT print any text, labels, badges, product names, or watermarks onto the generated picture. The output must be a clean, photorealistic interior photo.
7. FULL DESIGN VISIBILITY:
   - Display the full artistic design of each selected sample across its designated wall area without cropping out key patterns, flowers, or artwork.
8. SELECTED SCOPE & LAYERS:
Scope: ${designScope || 'Full Wall'}
${layerDescriptions.join('\n')}
`,
    });

    let response: any = null;
    let isQuotaCondition = false;

    try {
      console.log("Generating HD preview using gemini-3.1-flash-image (2K resolution)...");
      response = await ai.models.generateContent({
        model: "gemini-3.1-flash-image",
        contents: { parts: contents },
        config: {
          imageConfig: {
            aspectRatio: "4:3",
            imageSize: "2K",
          },
        },
      });
    } catch (primaryErr: any) {
      const pMsg = primaryErr?.message || String(primaryErr);
      if (pMsg.includes("429") || pMsg.includes("RESOURCE_EXHAUSTED") || pMsg.includes("quota") || pMsg.includes("Quota")) {
        isQuotaCondition = true;
        console.log("Gemini image API quota reached (Free Tier limit); seamlessly delegating to local HD architectural engine.");
      } else {
        console.log("Primary model response condition; attempting secondary image model...");
      }

      if (!isQuotaCondition) {
        try {
          response = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite-image",
            contents: { parts: contents },
            config: {
              imageConfig: {
                aspectRatio: "4:3",
              },
            },
          });
        } catch (secondaryErr: any) {
          console.log("Delegating to local HD architectural composite engine.");
          return res.status(200).json({
            success: false,
            fallbackToCanvas: true,
            notice: "Rendered with high-definition architectural composite engine."
          });
        }
      } else {
        return res.status(200).json({
          success: false,
          fallbackToCanvas: true,
          isQuotaExceeded: true,
          notice: "Rendered with high-definition architectural composite engine."
        });
      }
    }

    let generatedImageUrl: string | null = null;

    if (response?.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64Data = part.inlineData.data;
          const mime = part.inlineData.mimeType || "image/png";
          generatedImageUrl = `data:${mime};base64,${base64Data}`;
          break;
        }
      }
    }

    console.log("Generation response contains image:", !!generatedImageUrl);

    if (!generatedImageUrl) {
      return res.status(200).json({
        success: false,
        fallbackToCanvas: true,
        errorCode: "NO_GENERATED_IMAGE",
        error: "AI did not return image; falling back to local canvas.",
      });
    }

    return res.json({
      success: true,
      previewUrl: generatedImageUrl,
    });
  } catch (error: any) {
    const errorMessage = error?.message || String(error);
    const isQuotaError = errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("Quota exceeded");
    const isServiceUnavailable = errorMessage.includes("503") || errorMessage.includes("UNAVAILABLE") || errorMessage.includes("unavailable");
    
    if (isQuotaError || isServiceUnavailable) {
      console.log(`AI API temporary condition (${isServiceUnavailable ? '503 Unavailable' : '429 Rate Limit'}). Delegating to architectural canvas.`);
      return res.status(200).json({
        success: false,
        fallbackToCanvas: true,
        isQuotaExceeded: isQuotaError,
        isUnavailable: isServiceUnavailable,
        notice: "AI cloud service temporarily unavailable. Seamlessly rendered with local architectural engine."
      });
    }

    console.log("Delegating preview generation to local architectural engine:", errorMessage);
    return res.status(200).json({
      success: false,
      fallbackToCanvas: true,
      errorCode: "API_ERROR",
      notice: "Seamlessly rendering with local architectural engine.",
    });
  }
});

// Proxy image endpoint to safely convert external images to Base64 without CORS browser taint
app.get("/api/image-proxy", async (req, res) => {
  const imageUrl = req.query.url as string;
  if (!imageUrl) {
    return res.status(400).json({ error: "Missing url parameter" });
  }

  try {
    if (imageUrl.startsWith("data:")) {
      return res.json({ dataUrl: imageUrl });
    }

    const fetchRes = await fetch(imageUrl);
    if (!fetchRes.ok) {
      return res.status(fetchRes.status).json({ error: "Failed to fetch remote image" });
    }

    const contentType = fetchRes.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await fetchRes.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    return res.json({ dataUrl: `data:${contentType};base64,${base64}` });
  } catch (err: any) {
    console.error("Image proxy error:", err?.message);
    return res.status(500).json({ error: err?.message || "Failed to proxy image" });
  }
});

// --- Registration & Login Endpoints ---

// Register new user (ensures phone & email are strictly unique)
app.post("/api/auth/register", (req, res) => {
  try {
    const { name, phone, email, password } = req.body;
    const result = registerUser({ name, phone, email, password });
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.status(201).json({
      success: true,
      user: result.user,
      token: result.token,
      message: "Registration successful! Aapka account ban gaya hai.",
    });
  } catch (error: any) {
    console.error("Register error:", error);
    return res.status(500).json({ success: false, error: error.message || "Registration failed" });
  }
});

// Login user with Email OR Phone Number + Password
app.post("/api/auth/login", (req, res) => {
  try {
    const { identifier, password } = req.body;
    const result = loginUser({ identifier, password });
    if (!result.success) {
      return res.status(401).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      user: result.user,
      token: result.token,
      message: "Login successful! Welcome back.",
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, error: error.message || "Login failed" });
  }
});

// Forgot Password endpoint
app.post("/api/auth/forgot-password", (req, res) => {
  try {
    const { identifier, newPassword } = req.body;
    const result = resetUserPassword({ identifier, newPassword });
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      message: "Password successfully reset! Aap naye password se login kar sakte hain.",
    });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ success: false, error: error.message || "Password reset failed" });
  }
});

// Get current user profile by session token
app.get("/api/auth/me", (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, error: "Not authenticated" });
  }
  const user = getUserByToken(token);
  if (!user) {
    return res.status(401).json({ success: false, error: "Session expired or invalid" });
  }
  return res.json({ success: true, user });
});

// Logout endpoint
app.post("/api/auth/logout", (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  if (token) {
    logoutToken(token);
  }
  return res.json({ success: true, message: "Logged out successfully" });
});

// Sync Google Auth user
app.post("/api/auth/google-sync", (req, res) => {
  try {
    const { email, name, googleUid, phone } = req.body;
    const result = syncGoogleUser({ email, name, googleUid, phone });
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      user: result.user,
      token: result.token,
      needsPhone: result.needsPhone,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Failed to sync Google user" });
  }
});

// Complete registration by adding mandatory 10-digit unique mobile number
app.post("/api/auth/update-phone", (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
    if (!token) {
      return res.status(401).json({ success: false, error: "Not authenticated" });
    }
    const { phone } = req.body;
    const result = updateUserPhoneByToken(token, phone);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, user: result.user });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Failed to update phone number" });
  }
});

// Consume 1 preview from user's 3 Free Previews quota (or subscription)
app.post("/api/user/consume-preview", (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : "";
    const result = consumeUserPreviewByToken(token);
    if (!result.allowed) {
      return res.status(403).json({
        success: false,
        allowed: false,
        reason: result.reason,
        error: result.error,
        user: result.user,
      });
    }
    return res.json({
      success: true,
      allowed: true,
      user: result.user,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, allowed: false, error: error.message || "Failed to check preview quota" });
  }
});

// Activate a subscription plan for the authenticated user
app.post("/api/user/subscribe", (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : "";
    if (!token) {
      return res.status(401).json({ success: false, error: "Please login first" });
    }
    const { planId } = req.body;
    const result = activateUserSubscriptionByToken(token, planId || "pro");
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      user: result.user,
      message: "Subscription activated successfully!",
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Subscription activation failed" });
  }
});

// Upload PDF catalogue endpoint
app.post("/api/user/upload-pdf", (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : "";
    if (!token) {
      return res.status(401).json({ success: false, error: "Please login first" });
    }
    const result = uploadUserPdfByToken(token);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      user: result.user,
      message: "PDF uploaded successfully and counted!",
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "PDF upload failed" });
  }
});

// Update Shop Profile endpoint
app.post("/api/user/update-shop", (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : "";
    if (!token) {
      return res.status(401).json({ success: false, error: "Please login first" });
    }
    const { shopName, location, shopLogoUrl, profilePhotoUrl } = req.body;
    const result = updateShopProfileByToken(token, { shopName, location, shopLogoUrl, profilePhotoUrl });
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      user: result.user,
      message: "Shop profile updated successfully!",
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Shop update failed" });
  }
});

// Add or upload a catalogue item with name, details, size, price, image
app.post("/api/user/catalogue", (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : "";
    if (!token) {
      return res.status(401).json({ success: false, error: "Please login first" });
    }
    const { name, details, size, price, imageUrl } = req.body;
    const result = addCatalogueByToken(token, { name, details, size, price, imageUrl });
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      user: result.user,
      message: "Catalogue item added successfully!",
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Failed to add catalogue item" });
  }
});

// Get public shop showroom data by UID
app.get("/api/showroom/:uid", (req, res) => {
  try {
    const { uid } = req.params;
    const showroom = getShowroomByUid(uid);
    if (!showroom) {
      return res.status(404).json({ success: false, error: "Showroom not found" });
    }
    return res.json({ success: true, showroom });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Failed to fetch showroom" });
  }
});

// --- Admin Panel Endpoints ---
const adminTokens = new Set<string>();

app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body;
  if (verifyAdminCredentials(email, password)) {
    const token = crypto.randomBytes(32).toString('hex');
    adminTokens.add(token);
    return res.json({ success: true, token, message: "Admin login successful" });
  }
  return res.status(401).json({ success: false, error: "Invalid admin credentials (hy399035@gmail.com / harsh@9034)" });
});

app.get("/api/admin/dashboard", async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ success: false, error: "Unauthorized admin access" });
  }

  try {
    const users = getAllStoredUsers();
    const inquiries = await getAllInquiries();
    const designs = await getAllDesigns();

    return res.json({
      success: true,
      stats: {
        totalUsers: users.length,
        totalInquiries: inquiries.length,
        totalDesigns: designs.length,
      },
      users,
      inquiries,
      designs,
    });
  } catch (error: any) {
    console.error("Admin dashboard fetch error:", error);
    return res.status(500).json({ success: false, error: error.message || "Failed to fetch admin data" });
  }
});

app.post("/api/admin/approve-user", (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ success: false, error: "Unauthorized admin access" });
  }

  try {
    const { uid, status } = req.body;
    if (!uid || !['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, error: "Missing uid or invalid status" });
    }
    const result = adminApproveUserSubscription(uid, status);
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, user: result.user });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Failed to update user approval status" });
  }
});

app.post("/api/admin/update-user-quota", (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  if (!token || !adminTokens.has(token)) {
    return res.status(401).json({ success: false, error: "Unauthorized admin access" });
  }

  try {
    const { uid, subscriptionPlan, freePreviewsLimit, pdfsUploaded, subscriptionApprovalStatus } = req.body;
    if (!uid) {
      return res.status(400).json({ success: false, error: "Missing uid" });
    }
    const result = adminUpdateUserQuota({
      uid,
      subscriptionPlan,
      freePreviewsLimit: Number(freePreviewsLimit),
      pdfsUploaded: Number(pdfsUploaded),
      subscriptionApprovalStatus,
    });
    if (!result.success) {
      return res.status(400).json({ success: false, error: result.error });
    }
    return res.json({ success: true, user: result.user });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message || "Failed to update user quota and subscription" });
  }
});

// --- Cloud SQL Relational Database Endpoints ---

// Sync user account in PostgreSQL
app.post("/api/auth/sync", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email);
    res.json({ success: true, user });
  } catch (error: any) {
    console.error("Failed to sync user:", error);
    res.status(500).json({ error: error.message || "Failed to sync user" });
  }
});

// Fetch saved wall designs for the authenticated user from Cloud SQL
app.get("/api/designs", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userDesigns = await getUserDesigns(req.user!.uid);
    res.json({ success: true, designs: userDesigns });
  } catch (error: any) {
    console.error("Failed to fetch designs:", error);
    res.status(500).json({ error: error.message || "Failed to fetch designs" });
  }
});

// Save or update a wall design in Cloud SQL
app.post("/api/designs", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id, title, previewUrl, roomImageUrl, layers } = req.body;
    if (!id || !title || !previewUrl) {
      return res.status(400).json({ error: "Missing required design fields" });
    }

    // Ensure user row exists in PostgreSQL
    await getOrCreateUser(req.user!.uid, req.user!.email);

    const saved = await saveDesign({
      id,
      userUid: req.user!.uid,
      title,
      previewUrl,
      roomImageUrl,
      layers: typeof layers === "string" ? layers : JSON.stringify(layers),
    });
    res.json({ success: true, design: saved });
  } catch (error: any) {
    console.error("Failed to save design:", error);
    res.status(500).json({ error: error.message || "Failed to save design" });
  }
});

// Delete a wall design from Cloud SQL
app.delete("/api/designs/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    await deleteDesign(id, req.user!.uid);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete design:", error);
    res.status(500).json({ error: error.message || "Failed to delete design" });
  }
});

// Record customer quotation inquiry in Cloud SQL
app.post("/api/inquiries", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { name, phone, wallSize, message, materialSummary } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: "Name and phone are required" });
    }
    if (req.user?.uid) {
      await getOrCreateUser(req.user.uid, req.user.email);
    }
    const saved = await saveInquiry({
      id: `inq-${Date.now()}`,
      userUid: req.user?.uid || null,
      name,
      phone,
      wallSize,
      message,
      materialSummary,
    });
    res.json({ success: true, inquiry: saved });
  } catch (error: any) {
    console.error("Failed to save inquiry:", error);
    res.status(500).json({ error: error.message || "Failed to save inquiry" });
  }
});

// Fetch quotation inquiries for authenticated user from Cloud SQL
app.get("/api/inquiries", requireAuth, async (req: AuthRequest, res) => {
  try {
    const inquiriesList = await getUserInquiries(req.user!.uid);
    res.json({ success: true, inquiries: inquiriesList });
  } catch (error: any) {
    console.error("Failed to fetch inquiries:", error);
    res.status(500).json({ error: error.message || "Failed to fetch inquiries" });
  }
});

// Explicit SEO & AI Discovery routes ensuring HTTP 200 and exact Content-Type headers
app.get("/sitemap.xml", (req, res) => {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  const sitemapPath = path.join(process.cwd(), "public", "sitemap.xml");
  if (fs.existsSync(sitemapPath)) {
    res.sendFile(sitemapPath);
  } else {
    res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://wallpreview.ai.studio/</loc><lastmod>2026-11-05</lastmod></url></urlset>`);
  }
});

app.get("/robots.txt", (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  const robotsPath = path.join(process.cwd(), "public", "robots.txt");
  if (fs.existsSync(robotsPath)) {
    res.sendFile(robotsPath);
  } else {
    res.status(200).send("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: https://wallpreview.ai.studio/sitemap.xml");
  }
});

app.get("/llms.txt", (req, res) => {
  res.setHeader("Content-Type", "text/markdown; charset=utf-8");
  const llmsPath = path.join(process.cwd(), "public", "llms.txt");
  if (fs.existsSync(llmsPath)) {
    res.sendFile(llmsPath);
  } else {
    res.status(200).send("# WallPreview AI Studio\n> AI-powered visualizer for wall decor and interior businesses.");
  }
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

async function startServer() {
  const distPath = path.join(process.cwd(), "dist");
  const hasDist = fs.existsSync(distPath);

  // Serve static files from public/ directly (sitemap.xml, robots.txt, Google Search Console HTML verification tokens)
  app.use(express.static(path.join(process.cwd(), "public")));

  if (process.env.NODE_ENV !== "production" && !hasDist) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : undefined,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    if (hasDist) {
      app.use(express.static(distPath));
    }
    app.get("*", (req, res) => {
      if (hasDist && fs.existsSync(path.join(distPath, "index.html"))) {
        res.sendFile(path.join(distPath, "index.html"));
      } else {
        res.status(404).send("App not built yet. Run npm run build.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
