import { onRequestGet as __postback_ts_onRequestGet } from "C:\\Users\\hasan\\ribhi-main\\functions\\postback.ts"

export const routes = [
    {
      routePath: "/postback",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__postback_ts_onRequestGet],
    },
  ]