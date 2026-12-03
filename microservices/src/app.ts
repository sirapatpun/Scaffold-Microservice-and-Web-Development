
import { Elysia, t } from "elysia";
import { getCatalogProducts } from "./catalog";
import {
  createResource,
  deleteResource,
  getResourceById,
  listResources,
  ServiceError,
  updateResource,
} from "./resources";

const ResourceSchema = t.Object({
  id: t.String(),
  code: t.String(),
  name: t.String(),
  isActive: t.Boolean(),
  createdAt: t.String(),
});

const ResourceListSchema = t.Object({
  data: t.Array(ResourceSchema),
});

const ErrorResponseSchema = t.Object({
  error: t.Object({
    code: t.String(),
    message: t.String(),
  }),
});

const ProductSchema = t.Object({
  id: t.String(),
  name: t.String(),
  priceSatang: t.Number(),
  available: t.Boolean(),
});

const ProductListSchema = t.Object({
  data: t.Array(ProductSchema),
});

export const app = new Elysia()
  .onError(({ code, error, set }) => {
    if (error instanceof ServiceError) {
      set.status = error.status;

      return {
        error: {
          code: error.code,
          message: error.message,
        },
      };
    }

    if (code === "VALIDATION") {
      set.status = 422;

      return {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
        },
      };
    }
  })

  .get(
    "/health",
    () => ({ status: "ok" as const }),
    {
      response: t.Object({
        status: t.Literal("ok"),
      }),
    },
  )

  .get(
    "/api/v1/catalog/products",
    ({ query }) => ({
      data: getCatalogProducts(
        query.available === undefined
          ? undefined
          : query.available === "true",
      ),
    }),
    {
      query: t.Object({
        available: t.Optional(t.String()),
      }),
      response: {
        200: ProductListSchema,
      },
    },
  )

  .get(
    "/api/v1/resources",
    () => ({
      data: listResources(),
    }),
    {
      response: {
        200: ResourceListSchema,
      },
    },
  )

  .get(
    "/api/v1/resources/:id",
    ({ params }) => ({
      data: getResourceById(params.id),
    }),
    {
      response: {
        200: t.Object({ data: ResourceSchema }),
        404: ErrorResponseSchema,
      },
    },
  )

  .post(
    "/api/v1/resources",
    ({ body, set }) => {
      const created = createResource(body);

      set.status = 201;

      return {
        data: created,
      };
    },
    {
      body: t.Object({
        code: t.String(),
        name: t.String(),
      }),
      response: {
        201: t.Object({ data: ResourceSchema }),
        409: ErrorResponseSchema,
        422: ErrorResponseSchema,
      },
    },
  )

  .put(
    "/api/v1/resources/:id",
    ({ params, body }) => ({
      data: updateResource(params.id, body),
    }),
    {
      body: t.Object({
        code: t.String(),
        name: t.String(),
        isActive: t.Boolean(),
      }),
      response: {
        200: t.Object({ data: ResourceSchema }),
        404: ErrorResponseSchema,
        409: ErrorResponseSchema,
        422: ErrorResponseSchema,
      },
    },
  )

  .delete(
    "/api/v1/resources/:id",
    ({ params }) => ({
      data: deleteResource(params.id),
    }),
    {
      response: {
        200: t.Object({
          data: t.Object({
            id: t.String(),
            deleted: t.Literal(true),
          }),
        }),
        404: ErrorResponseSchema,
      },
    },
  );
