## Route plan

| URL | ไฟล์หน้า | เมนูร่วม / layout | แหล่งข้อมูล | สิ่งที่คาดว่าเห็น |
| --- | --- | --- | --- | --- |
| /week7 | web/src/routes/week7/+page.svelte | web/src/routes/week7/+layout.svelte | web/static/week7/resources.json | แสดงรายการทรัพยากร ปุ่มทดลอง Login/Logout และสถานะ |
| /week7/account | web/src/routes/week7/account/+page.svelte | web/src/routes/week7/+layout.svelte | ไม่มี | แสดงหัวข้อ Account และข้อความตัวอย่างข้อมูลบัญชี |

## Page outline

- /week7: แสดงเมนูนำทาง หัวข้อหน้าเว็บ ปุ่มทดลอง Login/Logout ข้อความสถานะ และรายการทรัพยากร
- /week7/account: แสดงเมนูนำทาง หัวข้อ Account และข้อความตัวอย่างข้อมูลบัญชี

## DOM map

- /week7: ใช้ nav และ a สำหรับเมนูนำทาง, main สำหรับเนื้อหาหลัก, h1 สำหรับหัวข้อ, button สำหรับทดลอง Login/Logout, p สำหรับสถานะ และ ul/li สำหรับรายการทรัพยากร
- /week7/account: ใช้เมนูนำทางจาก layout และ main สำหรับเนื้อหาหลัก โดยมี h1 สำหรับหัวข้อและ p สำหรับข้อความตัวอย่างข้อมูลบัญชี

## คำอธิบายแผน

- หน้าบัญชีอยู่ในโฟลเดอร์ใด: อยู่ในโฟลเดอร์ web/src/routes/week7/account/ โดยใช้ไฟล์ +page.svelte เพื่อสร้างหน้า /week7/account
- เหตุใดเมนูจึงอยู่ใน layout: เพราะทั้งสองหน้าต้องใช้เมนูนำทางร่วมกัน จึงวางเมนูไว้ใน +layout.svelte เพื่อไม่ต้องเขียนเมนูซ้ำในแต่ละหน้า
- การทดลอง Login/Logout เป็นเพียงการเปลี่ยนสถานะบนหน้าจอ ไม่ใช่ระบบยืนยันตัวตนจริง

## Action 3 — ผลการทดสอบ

- วันที่ตรวจ: 26 ธันวาคม 2026
- คำสั่งตรวจเฉพาะ Week 7: `bun run test:e2e -- e2e/week7-routing-load.spec.ts`
- คำสั่งตรวจทั้งโปรเจกต์: `bun run lint && bun run typecheck && bun run test`
- ESLint: ผ่าน
- TypeScript / Svelte: ผ่าน (0 errors, 0 warnings)
- Production build: ผ่าน
- E2E tests ทั้งโปรเจกต์: ผ่าน 16/16 tests
- Week 7 E2E tests: ผ่าน 8/8 tests

### ผลการทดสอบทั้ง 8 กรณี

| กรณีทดสอบ | ผลจริง |
| --- | --- |
| โหลด Layout และรายการ Resources | ผ่าน |
| ทดลอง Login / Logout | ผ่าน |
| เปิดหน้า Account โดยตรง | ผ่าน |
| ข้อมูลว่างจาก Empty Fixture | ผ่าน |
| HTTP Error 404 | ผ่าน |
| Network Error | ผ่าน |
| ข้อมูล JSON ไม่ถูกต้อง | ผ่าน |
| แสดง Empty State | ผ่าน |

### ข้อสรุปเรื่องหน้า Account

หน้า `/week7/account` สามารถเปิดได้โดยตรงโดยไม่ต้องเข้าสู่ระบบ เนื่องจากเป็นหน้า Preview สำหรับการเรียนรู้ และยังไม่มี Authorization Check จึงไม่ควรนำรูปแบบนี้ไปใช้กับหน้าที่มีข้อมูลส่วนบุคคลหรือข้อมูลที่ต้องจำกัดสิทธิ์ในระบบจริง