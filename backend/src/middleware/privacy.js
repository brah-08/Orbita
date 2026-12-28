/** Remove dados pessoais comuns antes de o texto sair do servidor. */
export function redact(text) {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[dado pessoal removido]')
    .replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/g, '[dado pessoal removido]')
    .replace(/(?:\+?55\s?)?\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}(?!\d)/g, '[dado pessoal removido]');
}
