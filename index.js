require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Bot } = require('grammy');

if (!process.env.BOT_TOKEN) { console.error('Put BOT_TOKEN in .env'); process.exit(1); }

const FILE = path.join(__dirname, 'data.json');
const db = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
const save = () => fs.writeFileSync(FILE, JSON.stringify(db));
const list = ctx => db[ctx.from.id] || (db[ctx.from.id] = []);
const month = () => new Date().toISOString().slice(0, 7);
const bot = new Bot(process.env.BOT_TOKEN);

bot.chatType('private').command(['start', 'help'], ctx => ctx.reply(
  'أوامر البوت:\n/add 12.5 قهوة — إضافة مصروف\n/month — ملخص هذا الشهر\n/last — آخر 10 مصاريف\n/undo — حذف آخر مصروف'));

bot.chatType('private').command('add', ctx => {
  const [num, ...rest] = ctx.match.trim().split(/\s+/);
  const amount = Number((num || '').replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return ctx.reply('مثال: /add 12.5 قهوة');
  list(ctx).push({ amount, note: rest.join(' ').slice(0, 100) || 'أخرى', date: new Date().toISOString() });
  save();
  return ctx.reply(`تم تسجيل ${amount.toFixed(2)}`);
});

bot.chatType('private').command('month', ctx => {
  const totals = {};
  let sum = 0;
  for (const e of list(ctx).filter(x => x.date.startsWith(month()))) {
    totals[e.note] = (totals[e.note] || 0) + e.amount;
    sum += e.amount;
  }
  if (!sum) return ctx.reply('لا يوجد مصاريف هذا الشهر.');
  const lines = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `• ${k}: ${v.toFixed(2)}`);
  return ctx.reply(`${lines.join('\n')}\n\nالمجموع: ${sum.toFixed(2)}`);
});

bot.chatType('private').command('last', ctx => {
  const rows = list(ctx).slice(-10).reverse().map(e => `${e.date.slice(0, 10)} — ${e.amount.toFixed(2)} — ${e.note}`);
  return ctx.reply(rows.join('\n') || 'القائمة فارغة.');
});

bot.chatType('private').command('undo', ctx => {
  const e = list(ctx).pop();
  if (!e) return ctx.reply('لا يوجد شيء للحذف.');
  save();
  return ctx.reply(`انحذف: ${e.amount.toFixed(2)} — ${e.note}`);
});

bot.catch(err => console.error(err.error));
bot.start();
