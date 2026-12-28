module.exports = {
  reactStrictMode: true,
  // 댓글 API 가 "실제 있는 글인지" 확인할 때 글 파일 목록을 읽으므로 서버 함수에 함께 담습니다
  outputFileTracingIncludes: {
    "/api/comments": ["./content/posts/*.md"],
    "/api/comments/react": ["./content/posts/*.md"],
    // 나만 보는 자료는 public/ 이 아니라 이 API 함수에만 담깁니다
    "/api/works/private": ["./.generated/private.json"],
  },
  async redirects() {
    return [
      // 예전 첫 화면의 검색 · 분류 주소와 레포 소개 주소를 새 자리로 보냅니다
      ...["tag", "category", "q"].map((key) => ({ source: "/", has: [{ type: "query", key, value: `(?<${key}>.+)` }], destination: `/insights?${key}=:${key}`, permanent: false })),
      { source: "/repo/markcont", destination: "/work/markcont", permanent: true },
      { source: "/repo/rsj-centralized-control", destination: "/work/central-rules", permanent: true },
    ]
  },
  async rewrites() {
    return [
      // 도트 이펙트 작업대 (public/fx/index.html)
      { source: '/fx', destination: '/fx/index.html' },
      // 웹 관리자 화면 (public/admin/index.html)
      { source: '/admin', destination: '/admin/index.html' },
      // RSS (빌드 전에 scripts/build-feed.mjs 가 public/feed.xml 을 만듭니다)
      { source: '/feed', destination: '/feed.xml' },
    ]
  },
}
