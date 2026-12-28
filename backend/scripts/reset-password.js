// Recuperação de senha do protótipo: quem administra o servidor gera uma senha provisória.
// Uso, na raiz do projeto: npm run reset-password -- email@exemplo.com
import { resetPassword } from '../src/services/accounts.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Informe o e-mail: npm run reset-password -- email@exemplo.com');
  process.exit(1);
}
const password = await resetPassword(email);
if (!password) {
  console.error('Nenhuma conta usa esse e-mail.');
  process.exit(1);
}
console.log(`Senha provisória: ${password}\nEntre com ela e troque em "Minha conta". As sessões abertas foram encerradas.`);
