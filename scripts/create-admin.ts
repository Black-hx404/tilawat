import { createInterface } from 'node:readline/promises';
import { run } from '../src/lib/db.ts';
import { hashPassword } from '../src/lib/auth.ts';

let username = process.env.ADMIN_USER;
let password = process.env.ADMIN_PASSWORD;
if (!username || !password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  username ||= await rl.question('اسم المستخدم: ');
  password ||= await rl.question('كلمة المرور (10 أحرف على الأقل): ');
  rl.close();
}
if (!username.trim() || password.length < 10) {
  console.error('اسم المستخدم مطلوب وكلمة المرور 10 أحرف على الأقل.');
  process.exit(1);
}
run('INSERT INTO admins (username, password) VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET password = excluded.password',
  username.trim(), hashPassword(password));
run('DELETE FROM sessions');
console.log('تم حفظ حساب المدير.');
