import { generateResponse } from "@lovable.dev/ai-gateway";
import { chargeAi } from "@/lib/txc-wallet.server";

export type Bill = { userId: string; feature: string; homeId?: string | null };

async function bill(r: unknown, b?: Bill) {
  if (!b) return;
  const u = (r as { usage?: { input_tokens?: number; output_tokens?: number } }).usage;
  await chargeAi(b.userId, b.feature, b.homeId ?? null, u?.input_tokens ?? 0, u?.output_tokens ?? 0);
}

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

export async function aiText(input: string, opts: { webSearch?: boolean; instructions?: string; bill?: Bill } = {}) {
  const r = await generateResponse({
    model: MODEL,
    instructions: opts.instructions,
    input,
    ...(opts.webSearch ? { tools: [{ type: "web_search" }] } : {}),
  } as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  await bill(r, opts.bill);
  return textOf(r);
}

export async function aiJson<T>(input: string, name: string, schema: Record<string, unknown>, instructions?: string, b?: Bill): Promise<T> {
  const r = await generateResponse({
    model: MODEL,
    instructions,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  } as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  await bill(r, b);
  return JSON.parse(textOf(r)) as T;
}

export type AiTurn = { role: "user" | "assistant"; text: string; imageDataUrl?: string | undefined };

/** Multi-turn call with optional photos (Responses API input_image parts). */
export async function aiConversation(turns: AiTurn[], opts: { instructions: string; webSearch?: boolean; bill?: Bill }) {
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
  await bill(r, opts.bill);
  return textOf(r);
}

export async function aiJsonWithImage<T>(text: string, imageDataUrl: string, name: string, schema: Record<string, unknown>, instructions?: string, b?: Bill): Promise<T> {
  const r = await generateResponse({
    model: MODEL,
    instructions,
    input: [{ role: "user", content: [{ type: "input_text", text }, { type: "input_image", image_url: imageDataUrl }] }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  } as unknown as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  await bill(r, b);
  return JSON.parse(textOf(r)) as T;
}

/** Structured JSON from a document (PDF via input_file, or a photo via input_image). */
export async function aiJsonWithFile<T>(text: string, file: { dataUrl: string; mime: string; filename: string }, name: string, schema: Record<string, unknown>, instructions?: string, b?: Bill): Promise<T> {
  const part = file.mime.startsWith("image/")
    ? { type: "input_image", image_url: file.dataUrl }
    : { type: "input_file", filename: file.filename, file_data: file.dataUrl };
  const r = await generateResponse({
    model: MODEL,
    instructions,
    input: [{ role: "user", content: [{ type: "input_text", text }, part] }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  } as unknown as Parameters<typeof generateResponse<typeof MODEL>>[0]);
  await bill(r, b);
  return JSON.parse(textOf(r)) as T;
}
