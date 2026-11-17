import type { APIRoute } from "astro";
import { createOpenGraphImage } from "../../lib/og-image";

export const GET: APIRoute = () => createOpenGraphImage();
