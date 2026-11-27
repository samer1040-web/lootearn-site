import { onRequestPost as __add_points_ts_onRequestPost } from "C:\\Users\\hasan\\ribhi-main\\functions\\add-points.ts"
import { onRequestGet as __postback_ts_onRequestGet } from "C:\\Users\\hasan\\ribhi-main\\functions\\postback.ts"

export const routes = [
    {
      routePath: "/add-points",
      mountPath: "/",
      method: "POST",
      middlewares: [],
      modules: [__add_points_ts_onRequestPost],
    },
  {
      routePath: "/postback",
      mountPath: "/",
      method: "GET",
      middlewares: [],
      modules: [__postback_ts_onRequestGet],
    },
  ]