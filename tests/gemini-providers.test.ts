import { afterEach, describe, expect, it, vi } from "vitest";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const stubFetch = (body: unknown, status = 200) => {
  const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
    jsonResponse(body, status),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const setEnv = (entries: Record<string, string>) => {
  for (const [key, value] of Object.entries(entries)) vi.stubEnv(key, value);
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Gemini and Manus generation providers", () => {
  it("calls the official OpenAI-compatible Gemini endpoint for text", async () => {
    setEnv({
      GEMINI_API_KEY: "test-gemini-key",
      GEMINI_TEXT_MODEL: "gemini-3.5-flash-lite",
      MANUS_API_KEY: "",
      MANUS_API_URL: "",
    });
    const fetchMock = stubFetch({
      id: "completion-1",
      created: 1,
      model: "gemini-3.5-flash-lite",
      choices: [{ index: 0, message: { role: "assistant", content: "{}" }, finish_reason: "stop" }],
    });
    vi.resetModules();
    const { invokeLLM } = await import("../server/_core/llm");

    await invokeLLM({ messages: [{ role: "user", content: "أعد JSON" }] });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-gemini-key");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: "gemini-3.5-flash-lite",
      messages: [{ role: "user", content: "أعد JSON" }],
    });
  });

  it("lists models from the Gemini compatibility endpoint", async () => {
    setEnv({ GEMINI_API_KEY: "test-gemini-key", MANUS_API_KEY: "", MANUS_API_URL: "" });
    const fetchMock = stubFetch({
      object: "list",
      data: [{ id: "gemini-3.5-flash-lite", object: "model", created: 1, owned_by: "google" }],
    });
    vi.resetModules();
    const { listLLMModels } = await import("../server/_core/llm");

    const models = await listLLMModels();

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/models",
    );
    expect(models.data[0]?.id).toBe("gemini-3.5-flash-lite");
  });

  it("uses Gemini Interactions API and returns generated image data as a data URL", async () => {
    setEnv({
      GEMINI_API_KEY: "test-gemini-key",
      GEMINI_IMAGE_MODEL: "gemini-3.1-flash-lite-image",
      MANUS_API_KEY: "",
      MANUS_API_URL: "",
    });
    const fetchMock = stubFetch({
      id: "interaction-1",
      steps: [
        {
          type: "model_output",
          content: [{ type: "image", data: "aGVsbG8=", mime_type: "image/png" }],
        },
      ],
    });
    vi.resetModules();
    const { generateImage } = await import("../server/_core/imageGeneration");

    const result = await generateImage({ prompt: "ورقة تعليمية على خلفية بيضاء" });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://generativelanguage.googleapis.com/v1beta/interactions");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("test-gemini-key");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: "gemini-3.1-flash-lite-image",
      input: "ورقة تعليمية على خلفية بيضاء",
    });
    expect(result.url).toBe("data:image/png;base64,aGVsbG8=");
  });

  it("preserves Manus Forge as the text fallback when Gemini is not configured", async () => {
    setEnv({
      GEMINI_API_KEY: "",
      MANUS_API_KEY: "test-manus-key",
      MANUS_API_URL: "https://forge.example",
    });
    const fetchMock = stubFetch({
      id: "completion-2",
      created: 2,
      model: "fallback",
      choices: [{ index: 0, message: { role: "assistant", content: "ok" }, finish_reason: "stop" }],
    });
    vi.resetModules();
    const { invokeLLM } = await import("../server/_core/llm");

    await invokeLLM({ messages: [{ role: "user", content: "test" }] });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://forge.example/v1/chat/completions");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-manus-key");
  });

  it("preserves Manus Forge as the image fallback when Gemini is not configured", async () => {
    setEnv({
      GEMINI_API_KEY: "",
      MANUS_API_KEY: "test-manus-key",
      MANUS_API_URL: "https://forge.example",
    });
    const fetchMock = stubFetch({
      image: { b64Json: "aGVsbG8=", mimeType: "image/png" },
    });
    vi.resetModules();
    const { generateImage } = await import("../server/_core/imageGeneration");

    const result = await generateImage({ prompt: "test illustration" });

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "https://forge.example/images.v1.ImageService/GenerateImage",
    );
    expect(result.url).toBe("data:image/png;base64,aGVsbG8=");
  });

  it("does not make a provider call when no server credential is configured", async () => {
    setEnv({
      GEMINI_API_KEY: "",
      MANUS_API_KEY: "",
      BUILT_IN_FORGE_API_KEY: "",
    });
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();
    const { invokeLLM } = await import("../server/_core/llm");

    await expect(invokeLLM({ messages: [{ role: "user", content: "test" }] })).rejects.toThrow(
      /GEMINI_API_KEY/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
