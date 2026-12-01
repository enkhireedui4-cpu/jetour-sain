import type { ReactNode } from "react";

export function FaqSection({
  title,
  items,
}: {
  title: string;
  items: { question: string; answer: ReactNode }[];
}) {
  return (
    <section aria-labelledby="faq-heading" className="section-pad-sm border-t border-[#E7E7EA] bg-white">
      <div className="container-page">
        <h2 id="faq-heading" className="type-h2 text-[#17181B]">{title}</h2>
        <dl className="mt-5 max-w-3xl divide-y divide-[#E7E7EA] border-y border-[#E7E7EA] lg:mt-7">
          {items.map(({ question, answer }) => (
            <div key={question} className="py-4 lg:py-5">
              <dt className="font-semibold text-[#17181B]">{question}</dt>
              <dd className="mt-1.5 leading-relaxed text-[#555B65] [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4">
                {answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
