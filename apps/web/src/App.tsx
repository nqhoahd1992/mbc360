import { useEffect, useRef, useState } from 'react';
import { Alert, App as AntApp, ConfigProvider, Drawer, Layout, Button, Grid, Spin } from 'antd';
import { EyeOutlined, MenuOutlined, SearchOutlined } from '@ant-design/icons';
import { HashRouter, Navigate, Route, Routes, matchPath, useLocation, useNavigationType } from 'react-router-dom';
import { useAppStore } from './store/useAppStore';
import { useSession } from './auth/useSession';
import { setPreviewWriteLock, usePermissionView } from './auth/previewMode';
import { roleLabel } from './utils/roles';
import AuthStatus from './components/AuthStatus';
import AppSidebar from './components/AppSidebar';
import AppsMenuButton from './apphub/AppsMenuButton';
import HeaderBreadcrumb from './components/HeaderBreadcrumb';
import ViewAsChip from './components/ViewAsChip';
import './App.css';
import AdminUsers from './pages/AdminUsers';
import AdminRoles from './pages/AdminRoles';
import AdminMarketProfiles from './pages/AdminMarketProfiles';
import AdminClaimsLibrary from './pages/AdminClaimsLibrary';
import AdminRmRisk from './pages/AdminRmRisk';
import AdminRestrictedCaution from './pages/AdminRestrictedCaution';
import AdminPiNames from './pages/AdminPiNames';
import Dashboard from './pages/Dashboard';
import ProjectList from './pages/ProjectList';
import ProjectOverview from './pages/ProjectOverview';
import PhasePage from './pages/PhasePage';
import BomCosting from './pages/BomCosting';
import ChangeControl from './pages/ChangeControl';
import EvidenceSummary from './pages/EvidenceSummary';
import PostMarketCapa from './pages/PostMarketCapa';
import ProductFeedback from './pages/ProductFeedback';
import RegisterHubPage from './pages/RegisterHubPage';
import CommandPalette from './components/CommandPalette';
import UnsavedChangesGuard from './components/UnsavedChangesGuard';
import PageSkeleton from './components/PageSkeleton';
import FormulationSafety from './pages/FormulationSafety';
import ProductDevelopmentReport from './pages/ProductDevelopmentReport';
import NeedsScientificBasis from './pages/NeedsScientificBasis';
import CarrierEmollientReview from './pages/CarrierEmollientReview';
import StudyProtocol from './pages/StudyProtocol';
import MedicalSummary from './pages/MedicalSummary';
import FragranceSafety from './pages/FragranceSafety';
import PublishedInformation from './pages/PublishedInformation';
import ReleasedLabelControl from './pages/ReleasedLabelControl';
import PackagingSpecsArtwork from './pages/PackagingSpecsArtwork';
import CompetitorLandscape from './pages/CompetitorLandscape';
import TargetProductTech from './pages/TargetProductTech';
import EvidenceClaimSupport from './pages/EvidenceClaimSupport';
import EvidenceSearchRules from './pages/EvidenceSearchRules';
import GateRulesMap from './pages/GateRulesMap';
import RoleMatrix from './pages/RoleMatrix';
import MySheets from './pages/MySheets';
import IntegrationsPage from './pages/IntegrationsPage';
import MyAccount from './pages/MyAccount';
import Login from './pages/Login';
import { HEADER_HEIGHT, TEXT } from './theme/tokens';
import { Logo } from './components/Logo';

const { Header, Content } = Layout;

// Router navigation leaves window.scrollY where it was, which is right for
// Back and wrong for everything else.
//
// Deliberately narrow: only a PATHNAME change resets — a query-string change
// must not, or every keystroke in the Sheet Map's search box (it writes filters
// to the URL) would yank the page to the top. A POP is left alone so Back
// returns you where you were, and a `?scrollTo=` deep link is left alone
// because that page is about to scroll to a section itself.
// The old company-wide /change-control address (a bookmark, an old link): Change Control belongs to a project now, so it opens on the
// project the sidebar is pinned to, or on the project list when none is.
function ChangeControlRedirect() {
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const exists = useAppStore((s) => s.projects.some((p) => p.identity.id === activeProjectId));
  return <Navigate replace to={activeProjectId && exists ? `/projects/${activeProjectId}/change-control` : '/projects'} />;
}

// The bare /bom address (an old bookmark or link): the three BOM / Costing sheets each have their own page and menu item, so it opens
// the Formula BOM, keeping any ?scrollTo= the link carried.
function BomIndexRedirect() {
  const { pathname, search } = useLocation();
  return <Navigate replace to={{ pathname: `${pathname.replace(/\/$/, '')}/formula`, search }} />;
}

function ScrollToTopOnNavigate() {
  const { pathname, search } = useLocation();
  const navigationType = useNavigationType();
  const lastPathname = useRef(pathname);

  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (navigationType === 'POP') return;
    if (new URLSearchParams(search).has('scrollTo')) return;
    window.scrollTo({ top: 0, left: 0 });
  }, [pathname, search, navigationType]);

  return null;
}

function Shell() {
  const setViewRole = useAppStore((s) => s.setViewRole);
  const loadPermissionGrid = useAppStore((s) => s.loadPermissionGrid);
  const loadMarketProfiles = useAppStore((s) => s.loadMarketProfiles);
  const loadProjects = useAppStore((s) => s.loadProjects);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);
  const session = useSession();
  const permissionView = usePermissionView();
  // A preview is read-only: the server would carry out a write with the real
  // (administrator) session, not the previewed role.
  useEffect(() => {
    setPreviewWriteLock(permissionView.previewing);
    // Also on <body>, so the inputs inside drawers (portalled out of the page)
    // are frozen too — see App.css.
    document.body.classList.toggle('app-previewing', permissionView.previewing);
  }, [permissionView.previewing]);
  // SW-31: a stopped project is final and read-only. The server already refuses every write; this freezes the
  // controls on screen too, the same way a preview does, for whichever project the route is showing.
  const routeProjectId = matchPath('/projects/:projectId/*', useLocation().pathname)?.params.projectId;
  const projectStopped = useAppStore((s) => !!routeProjectId && !!s.projects.find((p) => p.identity.id === routeProjectId)?.identity.stopped);
  useEffect(() => {
    document.body.classList.toggle('app-frozen', projectStopped);
  }, [projectStopped]);
  const projectsLoading = useAppStore((s) => s.projectsLoading);
  const projectsError = useAppStore((s) => s.projectsError);
  const projectCount = useAppStore((s) => s.projects.length);
  const location = useLocation();
  // Only the project-scoped screens (and the dashboard, which aggregates them)
  // are meaningless before the fetch resolves — My Account, Users & Roles and
  // Integrations read none of it and must not wait for it.
  const needsProjects = location.pathname === '/' || location.pathname.startsWith('/projects');

  // Below `lg` the sidebar collapses to zero width. Until now nothing could
  // bring it back — no trigger, no drawer — so on a phone or a narrow window
  // every link in the app became unreachable and the only way around was the
  // ⌘K palette, which needs a keyboard. The Header now carries a nav toggle at
  // those widths.
  const screens = Grid.useBreakpoint();
  // antd's `lg` is 992px. Reading matchMedia for the INITIAL value avoids a
  // first-render flash: Grid.useBreakpoint() returns {} before it measures,
  // which would read as "narrow" and briefly collapse the desktop sidebar.
  const [navOpen, setNavOpen] = useState(
    () => typeof window === 'undefined' || window.matchMedia('(min-width: 992px)').matches,
  );
  const wideScreen = screens.lg ?? navOpen;
  // Below md the header controls collapse to icons (see the Header below).
  const compactHeader = screens.md === false;
  useEffect(() => setNavOpen(wideScreen), [wideScreen]);
  // On a narrow screen the expanded sidebar covers most of the viewport, so a
  // link tap should close it rather than leave the content hidden behind it.
  useEffect(() => {
    if (!wideScreen) setNavOpen(false);
  }, [location.pathname, wideScreen]);

  // Load the role x capability grid once a session exists — it drives the
  // "View as" gate/phase/market-track permission checks (utils/permissions.ts)
  // and is edited on the Users & Roles Role Editor. Reloaded there after a
  // save so "View as" reflects the change live.
  useEffect(() => {
    if (session.user) {
      void loadPermissionGrid();
      // Round 4 question 4 — Regulatory's market profiles, server state like the grid.
      void loadMarketProfiles();
    }
  }, [session.user, loadPermissionGrid, loadMarketProfiles]);

  // M3 Phase 1: projects are server state now, so they are fetched once the
  // session resolves instead of being seeded into localStorage. Nothing renders
  // project data before this completes (the list simply shows empty), and
  // failures surface through `projectsError` rather than silently showing an
  // empty database.
  useEffect(() => {
    if (session.user) void loadProjects();
  }, [session.user, loadProjects]);

  // The session ends while the app is open (expired, or revoked by an AppHub
  // sign-out): every /api call then gets 401. Re-check the session on the first
  // one — gone → the Login screen below, at this same page, which goes straight
  // on to AppHub with ?next=<this page> and so comes back here (2026-11-17,
  // AppHub repo docs/11-ai-remove-password-login.md). /api/auth/* is left to
  // useSession itself. Installed here only: Shell is the one place rendering Login.
  const signedIn = !!session.user;
  const refreshSession = session.refresh;
  useEffect(() => {
    if (!signedIn) return;
    const original = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await original.call(window, input, init);
      if (res.status === 401) {
        const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, window.location.href);
        if (url.origin === window.location.origin && url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/auth/')) {
          void refreshSession();
        }
      }
      return res;
    };
    return () => {
      window.fetch = original;
    };
  }, [signedIn, refreshSession]);

  // Microsoft 365 SSO (through AppHub) is the only sign-in method — no session (never signed
  // in, signed out, or the session expired) means the Login screen, full
  // stop; nothing in the app is reachable while unauthenticated.
  if (session.loading) {
    return (
      // The very first thing anyone sees. A lone spinner on white reads as a
      // page that failed to load; naming the app says "this is starting".
      <div
        role="status"
        aria-live="polite"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          background: '#f5f5f5',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <Logo style={{ fontSize: 30, marginBottom: 8 }} />
          <div style={{ fontWeight: 700, fontSize: 20, letterSpacing: 0.2 }}>MBc360</div>
          <div style={{ color: TEXT.secondary, fontSize: 13 }}>Development &amp; Quality System</div>
        </div>
        <Spin />
        <span style={{ color: TEXT.secondary, fontSize: 12 }}>Signing you in…</span>
      </div>
    );
  }
  if (!session.user) {
    return <Login denied={session.denied} />;
  }

  return (
    <Layout hasSider style={{ minHeight: '100vh' }}>
      {/* Keyboard users otherwise tab through the entire sidebar — ~10 groups
          and dozens of register links — before reaching the page itself.
          Off-screen until focused; antd's Content renders a real <main>. */}
      <a
        href="#main-content"
        style={{
          position: 'absolute',
          left: -9999,
          top: 0,
          // Above the header (100) it lets you skip past; below antd's modal
          // layer (1000).
          zIndex: 200,
          padding: '8px 12px',
          background: '#fff',
          border: '1px solid #d9d9d9',
          borderRadius: 4,
        }}
        onFocus={(e) => {
          e.currentTarget.style.left = '8px';
          e.currentTarget.style.top = '8px';
        }}
        onBlur={(e) => {
          e.currentTarget.style.left = '-9999px';
        }}
      >
        Skip to content
      </a>
      {/* The sidebar scrolls inside its own 100vh column rather than with the
          page: a menu taller than the content used to make the document
          scrollable on a two-card screen, and router navigation (which keeps
          scrollY) then left a short page scrolled past its own end. */}
      {wideScreen ? (
        <div style={{ position: 'sticky', top: 0, left: 0, height: '100vh', flexShrink: 0, zIndex: 101 }}>
          <AppSidebar isAdmin={permissionView.isAdmin} narrow={false} />
        </div>
      ) : (
        <Drawer
          placement="left"
          open={navOpen}
          onClose={() => setNavOpen(false)}
          closable={false}
          size={320}
          styles={{ body: { padding: 0 } }}
          rootClassName="concept-tokens"
        >
          <AppSidebar isAdmin={permissionView.isAdmin} narrow />
        </Drawer>
      )}
      <Layout>
        {/* 2026-10-03 redesign (wireframe option A): a breadcrumb to the
            current page instead of the project name (already on the sidebar
            card and the page title), a search box that looks like one, the
            "View as" simulator as a chip that turns amber while it differs
            from the account's real role, and the avatar alone. */}
        <Header
          className="app-header"
          style={{
            height: HEADER_HEIGHT,
            lineHeight: 'normal',
            background: '#fff',
            padding: compactHeader ? '0 12px' : '0 24px',
            display: 'flex',
            alignItems: 'center',
            gap: compactHeader ? 8 : 16,
            borderBottom: '1px solid #f0f0f0',
            position: 'sticky',
            top: 0,
            // Must outrank antd's sticky TABLE header, which computes its own
            // z-index as `columns-count * 2 + zIndexTableFixed + 1` (table
            // style/sticky.js) — 21 for the 9-column Phase Gate Flow, and more
            // for a wide register. At the old value of 10 the table header
            // painted OVER this bar as it was pushed up past the top of its
            // container at the end of the table's scroll. 100 clears every
            // realistic column count and still sits far below antd's modal
            // layer (1000), so dialogs keep covering the header as before.
            zIndex: 100,
          }}
        >
          {!wideScreen && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              aria-label={navOpen ? 'Hide navigation' : 'Show navigation'}
              aria-expanded={navOpen}
              onClick={() => setNavOpen((open) => !open)}
              style={{ flexShrink: 0 }}
            />
          )}
          {/* AppHub "Apps" menu — in the sidebar rail on wide screens (AppSidebar), here while the sidebar is a drawer. */}
          {!wideScreen && <AppsMenuButton divider="after" />}
          <HeaderBreadcrumb fallback="MBc360" />
          <div className="app-header-tools">
            {compactHeader ? (
              <Button type="text" icon={<SearchOutlined />} aria-label="Search" onClick={() => setPaletteOpen(true)} />
            ) : (
              <button type="button" className="app-search" onClick={() => setPaletteOpen(true)}>
                <SearchOutlined />
                <span className="app-search-text">Search…</span>
                <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
              </button>
            )}
            {/* Previewing is an administrator's tool; nobody else sees the chip. */}
            {permissionView.realIsAdmin && (
              <ViewAsChip
                value={permissionView.previewRole}
                onChange={setViewRole}
                realRoleKeys={permissionView.realRoleKeys}
                compact={compactHeader}
              />
            )}
            <AuthStatus user={session.user} onLogout={session.logout} compact />
          </div>
        </Header>
        <Content id="main-content" style={{ padding: 16 }}>
          {/* The store has tracked `projectsLoading`/`projectsError` since M3
              Phase 1, but no screen ever read them: a slow load rendered
              "Active projects 0" and an empty table, and a FAILED load looked
              identical to an empty database — the exact thing the store's own
              comment claims it prevents. Both are surfaced here, once, rather
              than in each of the ~20 project pages. */}
          {projectsError && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 16 }}
              title="Could not load projects"
              description={projectsError}
              action={
                <Button size="small" onClick={() => void loadProjects()}>
                  Try again
                </Button>
              }
            />
          )}
          {permissionView.previewing && (
            <div className="app-preview-banner" role="status">
              <EyeOutlined />
              <span className="app-preview-banner-text">
                <b>Previewing as {roleLabel(permissionView.previewRole!)}</b> — read-only. Screens show what this role
                may do; nothing can be saved, signed or changed.
              </span>
              <Button size="small" onClick={() => setViewRole(null)}>
                Back to my role
              </Button>
            </div>
          )}
          {projectsLoading && projectCount === 0 && !projectsError && needsProjects ? (
            <PageSkeleton label="Loading projects…" />
          ) : (
          // Keyed by path (2026-10-02, user-reported): many routes share one
          // page component and only differ by a URL parameter (every register,
          // every phase, every project), so React used to keep the component —
          // and its unsaved draft — across them, and a blank row added on one
          // register reappeared on the next. The unsaved-changes guard has
          // already asked before the path changes, so a fresh page is what
          // "Leave" means. Query strings (a phase's ?gate tab) are not in the
          // key, so switching tabs does not remount.
          //
          // componentDisabled greys every antd control on the page (and in the
          // drawers it opens) while previewing, so the read-only state is
          // visible, not just refused on Save. Links and rows still work.
          <ConfigProvider componentDisabled={permissionView.previewing || projectStopped}>
          <Routes key={location.pathname}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<ProjectList />} />
            <Route path="/projects/:projectId" element={<ProjectOverview />} />
            <Route path="/projects/:projectId/phase/:phaseNo" element={<PhasePage />} />
            <Route path="/projects/:projectId/bom" element={<BomIndexRedirect />} />
            <Route path="/projects/:projectId/bom/:section" element={<BomCosting />} />
            <Route path="/projects/:projectId/formulation-safety" element={<FormulationSafety />} />
            <Route path="/projects/:projectId/product-development-report" element={<ProductDevelopmentReport />} />
            <Route path="/projects/:projectId/needs-scientific-basis" element={<NeedsScientificBasis />} />
            <Route path="/projects/:projectId/carrier-emollient-review" element={<CarrierEmollientReview />} />
            <Route path="/projects/:projectId/study-protocol" element={<StudyProtocol />} />
            <Route path="/projects/:projectId/medical-summary" element={<MedicalSummary />} />
            <Route path="/projects/:projectId/fragrance-safety" element={<FragranceSafety />} />
            <Route path="/projects/:projectId/published-information" element={<PublishedInformation />} />
            <Route path="/projects/:projectId/released-label-control" element={<ReleasedLabelControl />} />
            <Route path="/projects/:projectId/packaging-specs-artwork" element={<PackagingSpecsArtwork />} />
            <Route path="/projects/:projectId/competitor-landscape" element={<CompetitorLandscape />} />
            <Route path="/projects/:projectId/target-product-tech" element={<TargetProductTech />} />
            <Route path="/projects/:projectId/evidence-claim-support" element={<EvidenceClaimSupport />} />
            <Route path="/projects/:projectId/evidence-search-rules" element={<EvidenceSearchRules />} />
            <Route path="/projects/:projectId/gate-rules-map" element={<GateRulesMap />} />
            <Route path="/projects/:projectId/role-matrix" element={<RoleMatrix />} />
            <Route path="/projects/:projectId/my-sheets" element={<MySheets />} />
            <Route path="/projects/:projectId/registers/cat/:categoryKey" element={<RegisterHubPage />} />
            <Route path="/projects/:projectId/registers/reg/:registerKey" element={<RegisterHubPage />} />
            <Route path="/projects/:projectId/evidence" element={<EvidenceSummary />} />
            <Route path="/projects/:projectId/feedback" element={<ProductFeedback />} />
            <Route path="/projects/:projectId/post-market" element={<PostMarketCapa />} />
            <Route path="/projects/:projectId/change-control" element={<ChangeControl />} />
            {/* The old company-wide address: a project's Change Control is the project's own page now. */}
            <Route path="/change-control" element={<ChangeControlRedirect />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/account" element={<MyAccount />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/roles" element={<AdminRoles />} />
            {/* Round 4 question 4 — company-level reference data, beside Users & Roles
                because it is company scope, not project scope. */}
            <Route path="/admin/market-profiles" element={<AdminMarketProfiles />} />
            <Route path="/admin/rm-risk" element={<AdminRmRisk />} />
            <Route path="/admin/restricted-caution" element={<AdminRestrictedCaution />} />
            <Route path="/admin/pi-names" element={<AdminPiNames />} />
            <Route path="/admin/claims-library" element={<AdminClaimsLibrary />} />
          </Routes>
          </ConfigProvider>
          )}
        </Content>
      </Layout>
      <CommandPalette open={paletteOpen} setOpen={setPaletteOpen} />
      <UnsavedChangesGuard />
      <ScrollToTopOnNavigate />
    </Layout>
  );
}

export default function App() {
  // Brand colour #ad203a (2026-11-23). colorInfo and colorLink are set too:
  // antd derives links from colorInfo, not colorPrimary. styles/concept.css
  // --c-primary must match.
  return (
    // The focus ring of a text field is a neutral slate, not the brand red: a red ring around a field reads as a validation error.
    <ConfigProvider
      // A required field's asterisk goes AFTER the label text ("Project ID *"), like every other required mark in the app
      // (as-req, pic-req, RequiredMark), instead of antd's default before it. One place for every Form.Item.
      form={{
        requiredMark: (label, { required }) => (
          <>
            {label}
            {required && <span className="form-req">&nbsp;*</span>}
          </>
        ),
      }}
      theme={{
        token: { colorPrimary: '#ad203a', colorInfo: '#ad203a', colorLink: '#ad203a', borderRadius: 6 },
        components: {
          Input: { activeBorderColor: '#475569', hoverBorderColor: '#94a3b8', activeShadow: '0 0 0 2px rgba(71, 85, 105, 0.15)' },
          InputNumber: { activeBorderColor: '#475569', hoverBorderColor: '#94a3b8', activeShadow: '0 0 0 2px rgba(71, 85, 105, 0.15)' },
          Select: { activeBorderColor: '#475569', hoverBorderColor: '#94a3b8', activeOutlineColor: 'rgba(71, 85, 105, 0.15)' },
          DatePicker: { activeBorderColor: '#475569', hoverBorderColor: '#94a3b8', activeShadow: '0 0 0 2px rgba(71, 85, 105, 0.15)' },
        },
      }}
    >
      {/* antd's `App` component (2026-08-26, fixes "[antd: Modal] Static
          function can not consume context like dynamic theme"): the static
          Modal.confirm/message/notification functions render outside React's
          tree, so they never see ConfigProvider's theme. `App` provides a
          context-aware `modal`/`message`/`notification` via `App.useApp()` —
          UnsavedChangesGuard, GateFlowTable and RoleCapabilityEditor's
          Modal.confirm calls now use that instead of the static API. Must
          sit INSIDE ConfigProvider (reads its theme) and wrap everything that
          calls `App.useApp()`. */}
      <AntApp>
        <HashRouter>
          <Shell />
        </HashRouter>
      </AntApp>
    </ConfigProvider>
  );
}
