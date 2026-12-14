export type ModelSeoInput = {
  name: string;
  tagline: string;
  startingPrice?: string | null;
  price?: string | null;
};

const PHONE = "7010-8855";

export function modelSeo(model: ModelSeoInput) {
  const price = (model.startingPrice ?? model.price ?? "").replace(/-с$/, "").trim();

  const title = price
    ? `${model.name} үнэ ${price}, үзүүлэлт | Sain Motors`
    : `${model.name} үнэ, үзүүлэлт | Sain Motors`;

  const amount = price.match(/^(.+?)\s*₮$/)?.[1];
  const lead = amount
    ? `${model.name}: үнэ ${amount} төгрөгөөс эхэлнэ.`
    : `${model.name}.`;

  const description = `${lead} ${model.tagline}. Албан ёсны дистрибьютор Sain Motors: тест драйв, үнийн санал, утас ${PHONE}.`;

  return { title, description };
}
