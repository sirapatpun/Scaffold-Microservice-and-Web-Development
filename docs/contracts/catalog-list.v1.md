# API รายการสินค้า

| รายละเอียด | ข้อมูล |
|---|---|
| รุ่น | v1 |
| เจ้าของข้อเสนอ | Microservice |
| คำขอ | GET /api/v1/catalog/products |
| Request body | ไม่ส่ง |

## ข้อมูลสินค้า

| id | ชื่อสินค้า | priceSatang | available |
|---|---|---|---|
| pencil | ดินสอ | 1200 | true |
| ruler | ไม้บรรทัด | 2000 | false |
| eraser | ยางลบ | 800 | true |
| sharpener | กบเหลาดินสอ | 1500 | false |

## Query และ Response

| Query ที่ส่ง | Status ที่คาด | Response body ที่คาด | เหตุผล |
|---|---|---|---|
| availble=true | 200 | date มี pencil,eraser | ดินสอและปากกามีค่าเป็น true |
| availble=false | 200 | date มี ruler,sharpener | ไม้บรรทัดและกบเหลาดินสอมีค่าเป็น false |
| availble=yes | 422 | Error | ไม่มีค่า |
| ไม่ใส่availble | 200 | date มี pencil,eraser,ruler,sharpener | เพราะเป็นค่าว่างจึงส่งเป็นค่าทั้งหมด |