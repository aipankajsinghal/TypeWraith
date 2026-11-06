import { parseInline, type PreviewBlock } from '../export/preview';

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((token, index) => {
        let content: React.ReactNode = token.text;
        if (token.code) content = <code className="bg-(--dim)/30 px-1">{content}</code>;
        if (token.italic) content = <em>{content}</em>;
        if (token.bold) content = <strong>{content}</strong>;
        if (token.strike) content = <s>{content}</s>;
        return <span key={index}>{content}</span>;
      })}
    </>
  );
}

function Block({ block }: { block: PreviewBlock }) {
  if (block.kind === 'hr') return <hr className="my-4 border-(--dim)" />;
  if (block.kind === 'code') {
    return (
      <pre className="my-3 overflow-x-auto border border-(--dim) p-2 text-(--dim)">
        {block.text}
      </pre>
    );
  }
  if (block.kind === 'heading') {
    const className = 'mt-4 mb-2 text-(--fg)';
    if (block.level === 1) return <h1 className={`${className} text-xl`}>{block.text}</h1>;
    if (block.level === 2) return <h2 className={`${className} text-lg`}>{block.text}</h2>;
    return <h3 className={`${className} text-base`}>{block.text}</h3>;
  }
  if (block.kind === 'list') {
    const items = block.items.map((item, index) => (
      <li key={index}>
        <Inline text={item} />
      </li>
    ));
    return block.ordered ? (
      <ol className="my-2 list-decimal space-y-1 pl-6">{items}</ol>
    ) : (
      <ul className="my-2 list-disc space-y-1 pl-6">{items}</ul>
    );
  }
  if (block.kind === 'quote') {
    return (
      <blockquote className="my-3 border-l-2 border-(--dim) pl-3 text-(--dim)">
        <Inline text={block.text} />
      </blockquote>
    );
  }
  return (
    <p className="my-2">
      <Inline text={block.text} />
    </p>
  );
}

export default function PreviewBlocks({ blocks }: { blocks: PreviewBlock[] }) {
  if (blocks.length === 0) return <p className="text-(--dim)">Empty document.</p>;
  return (
    <>
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </>
  );
}
