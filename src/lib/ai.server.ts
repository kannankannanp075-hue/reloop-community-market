import { generateEmbeddings, streamResponse, GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";

export function aiErrorMessage(e: unknown): string {
  if (e instanceof PaymentRequiredError) return "The AI service is out of credits. Add credits to the workspace to use AI features.";
  if (e instanceof RateLimitError) return "The AI service is busy right now. Please try again in a minute.";
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus);
    return "The AI service could not complete this request.";
  }
  console.error(e);
  return "The AI feature failed. Please try again.";
}

type JsonSchema = { type: "object"; properties: Record<string, unknown>; required: string[]; additionalProperties: false };
type Part = { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "low" };

/** Asks the model for a JSON object that follows the schema and returns the parsed result. */
export async function askJson<T>(instructions: string, parts: Part[], name: string, schema: JsonSchema): Promise<T> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input: [{ role: "user", content: parts }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let out = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") out += ev.delta;
  }
  return JSON.parse(out) as T;
}

export async function embed(text: string): Promise<string> {
  const res = await generateEmbeddings({ model: "google/gemini-embedding-2", input: text.slice(0, 4000) });
  const vec = res.data[0]?.embedding;
  if (!Array.isArray(vec)) throw new Error("No embedding returned");
  return `[${vec.join(",")}]`;
}
