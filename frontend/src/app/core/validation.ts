/** As mesmas regras do servidor (backend/src/routes/validation.js). O servidor confere tudo de novo. Nas contas do navegador, quem confere é BrowserAccounts. */
export const nameError = (v: string) => (v.trim().length < 2 ? 'Escreva um nome com pelo menos 2 letras.' : v.trim().length > 30 ? 'Use até 30 letras.' : /[<>]/.test(v) ? 'Use só letras, números e espaços.' : '');
export const emailError = (v: string) => (!v.trim() ? 'Escreva o e-mail.' : /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(v.trim()) ? '' : 'Confira o e-mail. O formato é nome@exemplo.com.');
export const passwordError = (v: string) => (v.length < 8 ? 'A senha precisa ter pelo menos 8 caracteres.' : '');
export const confirmError = (v: string, password: string) => (!v ? 'Repita a senha.' : v !== password ? 'As duas senhas estão diferentes.' : '');
