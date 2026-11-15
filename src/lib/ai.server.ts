import { generateResponse } from "@lovable.dev/ai-gateway";

const MODEL = "openai/gpt-6-astra" as const;

function textOf(r: unknown): string {
  const res = r as { output_text?: string; output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> };
  if (res.output_text) return res.output_text;
  return (res.output ?? [])
    .filter((o) => o.type === "message")
    .flatMap((o) => o.content ?? [])
    .filter((c) => c.type === "output_text")
    .map((c) => c.text ?? "")
    .join("\n");
}

export async function aiText(input: string, opts: { webSearch?: boolean; instructions?: string } = {}) {
  const r = await generateResponse({
    model: MODEL,
    instructions: opts.instructions,
    input,
    ...(opts.webSearch ? { tools: [{ type: "web_search" }] } : {}),
  } as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  return textOf(r);
}

export async function aiJson<T>(input: string, name: string, schema: Record<string, unknown>, instructions?: string): Promise<T> {
  const r = await generateResponse({
    model: MODEL,
    instructions,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  } as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  return JSON.parse(textOf(r)) as T;
}

export type AiTurn = { role: "user" | "assistant"; text: string; imageDataUrl?: string | undefined };

/** Multi-turn call with optional photos (Responses API input_image parts). */
export async function aiConversation(turns: AiTurn[], opts: { instructions: string; webSearch?: boolean }) {
  const input = turns.map((t) =>
    t.role === "assistant"
      ? { role: "assistant", content: [{ type: "output_text", text: t.text }] }
      : {
          role: "user",
          content: [
            { type: "input_text", text: t.text },
            ...(t.imageDataUrl ? [{ type: "input_image", image_url: t.imageDataUrl }] : []),
          ],
        },
  );
  const r = await generateResponse({
    model: MODEL,
    instructions: opts.instructions,
    input,
    ...(opts.webSearch ? { tools: [{ type: "web_search" }] } : {}),
  } as unknown as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  return textOf(r);
}

export async function aiJsonWithImage<T>(text: string, imageDataUrl: string, name: string, schema: Record<string, unknown>, instructions?: string): Promise<T> {
  const r = await generateResponse({
    model: MODEL,
    instructions,
    input: [{ role: "user", content: [{ type: "input_text", text }, { type: "input_image", image_url: imageDataUrl }] }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  } as unknown as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  return JSON.parse(textOf(r)) as T;
}
