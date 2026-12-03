import { ZIZAAPP_URL, ZIZAVAULT_URL } from "@/lib/zizaapp";

export default function EcosystemFooter() {
  return (
    <footer className="mt-10 text-center text-sm muted">
      <span>Part of the Ziza Ecosystem · </span>
      <a className="hover:text-violet-400" href={ZIZAAPP_URL} target="_blank" rel="noreferrer">ZizaApp</a>
      <span> · </span>
      <a className="hover:text-violet-400" href={ZIZAVAULT_URL} target="_blank" rel="noreferrer">Ziza Vault</a>
    </footer>
  );
}
