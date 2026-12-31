import { ENV } from "./env";

const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const MAX_IMAGE_BASE64_LENGTH = 4_000_000;

type ImageInput = {
  url?: string;
  b64Json?: string;
  mimeType?: string;
};

export type GenerateImageOptions = {
  prompt: string;
  originalImages?: ImageInput[];
  /** Provider model ID. Omit to use the configured provider default. */
  model?: string;
  /** Retained for Forge compatibility; Gemini uses its model defaults. */
  quality?: string;
};

export type GenerateImageResponse = {
  url?: string;
};

type GeminiImagePart = {
  type?: string;
  data?: string;
  mime_type?: string;
  mimeType?: string;
  uri?: string;
};

type GeminiInteractionResponse = {
  error?: { message?: string };
  output_image?: GeminiImagePart;
  steps?: Array<{ type?: string; content?: GeminiImagePart[] }>;
};

const isGeminiConfigured = () => ENV.geminiApiKey.trim().length > 0;

const toGeminiImagePart = (image: ImageInput): GeminiImagePart => {
  const inline = image.b64Json ?? (image.url?.startsWith("data:") ? image.url : undefined);
  if (inline) {
    const match = inline.match(/^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i);
    const data = match?.[2] ?? inline;
    const mimeType = image.mimeType ?? match?.[1] ?? "image/png";
    if (!mimeType.startsWith("image/")) {
      throw new Error("Gemini image input must use an image MIME type");
    }
    if (data.length > MAX_IMAGE_BASE64_LENGTH) {
      throw new Error("Gemini image input exceeds local limit");
    }
    return { type: "image", data, mime_type: mimeType };
  }

  if (image.url) {
    const url = new URL(image.url);
    if (url.protocol !== "https:") {
      throw new Error("Gemini image URLs must use HTTPS");
    }
    return { type: "image", uri: url.toString() };
  }

  throw new Error("Gemini image input is missing data or an HTTPS URL");
};

const extractGeneratedImage = (result: GeminiInteractionResponse) => {
  const candidates: GeminiImagePart[] = [];
  if (result.output_image) candidates.push(result.output_image);
  for (const step of result.steps ?? []) {
    if (step.type === "model_output") {
      candidates.push(...(step.content ?? []));
    }
  }

  return candidates.find((part) => part.type === "image" && part.data);
};

async function generateImageWithGemini(options: GenerateImageOptions): Promise<GenerateImageResponse> {
  const imageInputs = (options.originalImages ?? []).map(toGeminiImagePart);
  const input = imageInputs.length
    ? [{ type: "text", text: options.prompt }, ...imageInputs]
    : options.prompt;

  const response = await fetch(GEMINI_INTERACTIONS_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": ENV.geminiApiKey,
    },
    body: JSON.stringify({
      model: options.model ?? ENV.geminiImageModel,
      input,
    }),
    signal: AbortSignal.timeout(90_000),
  });

  if (!response.ok) {
    throw new Error(`Gemini image generation failed (${response.status})`);
  }

  const result = (await response.json()) as GeminiInteractionResponse;
  if (result.error) throw new Error("Gemini image generation returned an error");
  const image = extractGeneratedImage(result);
  if (!image?.data) throw new Error("Gemini returned no inline image data");

  const mimeType = image.mime_type ?? image.mimeType ?? "image/png";
  if (!mimeType.startsWith("image/")) {
    throw new Error("Gemini returned an unsupported image MIME type");
  }
  if (image.data.length > MAX_IMAGE_BASE64_LENGTH) {
    throw new Error("Generated image exceeds local limit");
  }

  return { url: `data:${mimeType};base64,${image.data}` };
}

async function generateImageWithManus(options: GenerateImageOptions): Promise<GenerateImageResponse> {
  if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
    throw new Error("Configure GEMINI_API_KEY or Manus image service credentials");
  }

  const baseUrl = ENV.forgeApiUrl.endsWith("/") ? ENV.forgeApiUrl : `${ENV.forgeApiUrl}/`;
  const fullUrl = new URL("images.v1.ImageService/GenerateImage", baseUrl).toString();
  const { model } = options;
  const quality = options.quality ?? (model === "MODEL_GPT_IMAGE_2" ? "medium" : undefined);

  const response = await fetch(fullUrl, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "connect-protocol-version": "1",
      authorization: `Bearer ${ENV.forgeApiKey}`,
    },
    body: JSON.stringify({
      prompt: options.prompt,
      originalImages: options.originalImages || [],
      ...(model ? { model } : {}),
      ...(quality ? { quality } : {}),
    }),
    signal: AbortSignal.timeout(90_000),
  });

  if (!response.ok) {
    throw new Error(`Manus image generation failed (${response.status})`);
  }

  const result = (await response.json()) as {
    error?: { message?: string };
    image?: { b64Json?: string; mimeType?: string };
  };
  const image = result.image;
  if (result.error || !image?.b64Json || !image.mimeType?.startsWith("image/")) {
    throw new Error("Manus image service returned no usable image");
  }
  if (image.b64Json.length > MAX_IMAGE_BASE64_LENGTH) {
    throw new Error("Generated image exceeds local limit");
  }
  return { url: `data:${image.mimeType};base64,${image.b64Json}` };
}

export async function generateImage(options: GenerateImageOptions): Promise<GenerateImageResponse> {
  if (isGeminiConfigured()) return generateImageWithGemini(options);
  return generateImageWithManus(options);
}

export type ImageModelInfo = {
  model?: string;
  id?: string;
};

export type ListImageModelsResponse = {
  models: ImageModelInfo[];
};

export async function listImageModels(): Promise<ListImageModelsResponse> {
  if (isGeminiConfigured()) {
    return {
      models: [{ model: ENV.geminiImageModel, id: ENV.geminiImageModel }],
    };
  }

  if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
    throw new Error("Configure GEMINI_API_KEY or Manus image service credentials");
  }

  const baseUrl = ENV.forgeApiUrl.endsWith("/") ? ENV.forgeApiUrl : `${ENV.forgeApiUrl}/`;
  const fullUrl = new URL("images.v1.ImageService/ListModels", baseUrl).toString();
  const response = await fetch(fullUrl, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "connect-protocol-version": "1",
      authorization: `Bearer ${ENV.forgeApiKey}`,
    },
    body: "{}",
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `List image models failed (${response.status} ${response.statusText})${detail ? `: ${detail}` : ""}`,
    );
  }

  const result = (await response.json()) as { models?: ImageModelInfo[] };
  return { models: result.models ?? [] };
}
