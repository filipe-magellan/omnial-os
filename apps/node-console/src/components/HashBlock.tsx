import { hashGroups } from "../lib/format";

/** `tr-hash`: a sha256 in two rows of 4-character groups, for comparing by eye. */
export function HashBlock({ hash }: { hash: string }) {
  const g = hashGroups(hash);
  return (
    <code className="tr-hash">
      <span className="tr-hash__alg">sha256</span>
      <br />
      {g.slice(0, 8).join(" ")}
      <br />
      {g.slice(8).join(" ")}
    </code>
  );
}
