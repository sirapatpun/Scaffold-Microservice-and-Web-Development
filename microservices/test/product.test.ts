
import {
  afterAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";

// กำหนดให้ใช้ฐานข้อมูลสำหรับทดสอบแบบ in-memory
Bun.env.DATABASE_PATH = ":memory:";

// Import หลังจากกำหนด DATABASE_PATH แล้ว
const { app } = await import("../src/app");
const { sqlite, db } = await import("../src/db/client");

const BASE_URL = "http://localhost/api/v1/resources";

// ใช้ schema และ migration ของโปรเจกต์
const schema = await import("../src/db/schema");

migrate(db, { migrationsFolder: "./drizzle" });

type Resource = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  createdAt: string;
};

type DataResponse<T> = {
  data: T;
};

type ErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

async function sendRequest(
  path = "",
  method = "GET",
  payload?: unknown,
): Promise<Response> {
  return app.handle(
    new Request(`${BASE_URL}${path}`, {
      method,
      headers: payload === undefined
        ? undefined
        : { "content-type": "application/json" },
      body: payload === undefined
        ? undefined
        : JSON.stringify(payload),
    }),
  );
}

async function readResources(): Promise<Resource[]> {
  const response = await sendRequest();

  expect(response.status).toBe(200);

  const body = await response.json() as DataResponse<Resource[]>;
  expect(Array.isArray(body.data)).toBe(true);

  return body.data;
}

async function createResource(
  code: string,
  name = `Test ${code}`,
): Promise<{ response: Response; resource?: Resource }> {
  const response = await sendRequest("", "POST", { code, name });

  if (response.status !== 201) {
    return { response };
  }

  const body = await response.json() as DataResponse<Resource>;

  return { response, resource: body.data };
}

async function expectApiError(
  response: Response,
  status: number,
  expectedCode?: string,
): Promise<void> {
  expect(response.status).toBe(status);

  const body = await response.json() as ErrorResponse;

  expect(body.error).toMatchObject({
    code: expectedCode ?? expect.any(String),
    message: expect.any(String),
  });
}

describe("Resources API v1", () => {
  beforeEach(() => {
    // ล้างข้อมูลก่อนเริ่มแต่ละ Test
    sqlite.exec('DELETE FROM "resources"');
  });

  afterAll(() => {
    sqlite.close();
  });

  test("GET resources คืน data ว่างเมื่อไม่มีข้อมูล", async () => {
    const response = await sendRequest();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: [] });
  });

  test("GET resources เรียงตาม code", async () => {
    const first = await createResource("B02", "Resource B02");
    const second = await createResource("A01", "Resource A01");

    expect(first.response.status).toBe(201);
    expect(second.response.status).toBe(201);

    const resources = await readResources();

    expect(resources.map((resource) => resource.code))
      .toEqual(["A01", "B02"]);
  });

  test("POST เพิ่ม Resource สำเร็จและ GET ตาม id ได้", async () => {
    const { response, resource } = await createResource(
      "NOTE-001",
      "สมุดบันทึก",
    );

    expect(response.status).toBe(201);
    expect(resource).toBeDefined();

    expect(resource).toEqual({
      id: expect.any(String),
      code: "NOTE-001",
      name: "สมุดบันทึก",
      isActive: true,
      createdAt: expect.any(String),
    });

    const readResponse = await sendRequest(
      `/${encodeURIComponent(resource!.id)}`,
    );

    expect(readResponse.status).toBe(200);
    expect(await readResponse.json()).toEqual({ data: resource });
  });

  test("GET id ที่ไม่มีอยู่คืน 404 และ NOT_FOUND", async () => {
    const response = await sendRequest("/missing-resource-id");

    await expectApiError(response, 404, "NOT_FOUND");
  });

  test("POST code ซ้ำคืน 409 และไม่เพิ่มข้อมูล", async () => {
    const original = await createResource("EQ-001", "โปรเจกเตอร์");

    expect(original.response.status).toBe(201);

    const before = await readResources();

    const response = await sendRequest("", "POST", {
      code: "EQ-001",
      name: "โปรเจกเตอร์รุ่นซ้ำ",
    });

    await expectApiError(response, 409, "CODE_ALREADY_EXISTS");

    expect(await readResources()).toEqual(before);
  });

  test("POST code ว่างคืน 422", async () => {
    const response = await sendRequest("", "POST", {
      code: "",
      name: "สินค้าทดสอบ",
    });

    await expectApiError(response, 422);
    expect(await readResources()).toEqual([]);
  });

  test("POST code ที่มีแต่ช่องว่างคืน 422", async () => {
    const response = await sendRequest("", "POST", {
      code: "   ",
      name: "สินค้าทดสอบ",
    });

    await expectApiError(response, 422);
    expect(await readResources()).toEqual([]);
  });

  test("POST name ที่มีแต่ช่องว่างคืน 422", async () => {
    const response = await sendRequest("", "POST", {
      code: "EQ-002",
      name: "   ",
    });

    await expectApiError(response, 422);
    expect(await readResources()).toEqual([]);
  });

  test("PUT แก้ไข Resource สำเร็จ", async () => {
    const created = await createResource("EQ-003", "โปรเจกเตอร์");

    expect(created.response.status).toBe(201);
    expect(created.resource).toBeDefined();

    const id = created.resource!.id;

    const response = await sendRequest(
      `/${encodeURIComponent(id)}`,
      "PUT",
      {
        code: "EQ-003-NEW",
        name: "โปรเจกเตอร์รุ่นใหม่",
        isActive: false,
      },
    );

    expect(response.status).toBe(200);

    const body = await response.json() as DataResponse<Resource>;

    expect(body.data).toMatchObject({
      id,
      code: "EQ-003-NEW",
      name: "โปรเจกเตอร์รุ่นใหม่",
      isActive: false,
    });

    expect(body.data.createdAt).toBe(created.resource!.createdAt);
  });

  test("PUT id ที่ไม่มีอยู่คืน 404", async () => {
    const response = await sendRequest(
      "/missing-resource-id",
      "PUT",
      {
        code: "EQ-004",
        name: "ไม่มีรายการนี้",
        isActive: true,
      },
    );

    await expectApiError(response, 404, "NOT_FOUND");
    expect(await readResources()).toEqual([]);
  });

  test("PUT code ซ้ำกับ Resource อื่นคืน 409", async () => {
    const first = await createResource("EQ-005", "รายการแรก");
    const second = await createResource("EQ-006", "รายการที่สอง");

    expect(first.response.status).toBe(201);
    expect(second.response.status).toBe(201);

    const before = await readResources();

    const response = await sendRequest(
      `/${encodeURIComponent(second.resource!.id)}`,
      "PUT",
      {
        code: "EQ-005",
        name: "พยายามใช้ code ซ้ำ",
        isActive: false,
      },
    );

    await expectApiError(response, 409, "CODE_ALREADY_EXISTS");
    expect(await readResources()).toEqual(before);
  });

  test("DELETE id ที่ไม่มีอยู่คืน 404", async () => {
    const response = await sendRequest(
      "/missing-resource-id",
      "DELETE",
    );

    await expectApiError(response, 404, "NOT_FOUND");
  });

  test("DELETE Resource สำเร็จและอ่านซ้ำไม่พบ", async () => {
    const created = await createResource(
      "EQ-007",
      "รายการสำหรับทดสอบการลบ",
    );

    expect(created.response.status).toBe(201);
    expect(created.resource).toBeDefined();

    const id = created.resource!.id;

    const response = await sendRequest(
      `/${encodeURIComponent(id)}`,
      "DELETE",
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { id, deleted: true },
    });

    const readAfterDelete = await sendRequest(
      `/${encodeURIComponent(id)}`,
    );

    await expectApiError(readAfterDelete, 404, "NOT_FOUND");
    expect((await readResources()).some((item) => item.id === id))
      .toBe(false);
  });
});
