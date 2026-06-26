import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
  // Public Pages with Header and Footer
  layout("routes/publicLayout.tsx", [
    index("routes/home.tsx"),
    route("news", "routes/newsList.tsx"),
    route("news/:slug", "routes/newsDetail.tsx"),
    route("about", "routes/about.tsx"),
    route("galleries", "routes/gallery.tsx"),
    route("portfolio", "routes/portfolio.tsx"),
  ]),

  // Clean Auth Pages
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),

  // Private routes (Member)
  layout("routes/privateRoute.tsx", [
    layout("routes/memberDashboardLayout.tsx", [
      route("dashboard", "routes/dashboard.tsx"),
      route("members", "routes/members.tsx"),
      route("profile", "routes/profile.tsx"),
      route("aspirations", "routes/aspirations.tsx"),
      route("references", "routes/references.tsx"),
      route("surat/riwayat", "routes/riwayatSurat.tsx"),
      route("surat/pilih", "routes/pilihSurat.tsx"),
      route("surat/form/:id", "routes/formSurat.tsx"),
    ])
  ]),

  // Admin Private Pages
  layout("routes/adminRoute.tsx", [
    layout("routes/adminDashboardLayout.tsx", [
      route("admin/dashboard", "routes/adminDashboard.tsx"),
      route("admin/members", "routes/manageMembers.tsx"),
      route("admin/news", "routes/manageNews.tsx"),
      route("admin/galleries", "routes/manageGallery.tsx"),
      route("admin/portfolio", "routes/managePortfolio.tsx"),
      route("admin/about", "routes/manageAbout.tsx"),
      route("admin/aspirations", "routes/manageAspirations.tsx"),
      route("admin/references", "routes/manageReferences.tsx"),
      route("admin/jenis-surat", "routes/manageJenisSurat.tsx"),
      route("admin/surat", "routes/managePengajuanSurat.tsx"),
    ])
  ]),

  // API v1 Catch-All route
  route("api/v1/*", "routes/api.v1.$.ts"),

  // Catch-all Redirect
  route("*", "routes/catchall.tsx"),
] satisfies RouteConfig;
