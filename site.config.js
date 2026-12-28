const CONFIG = {
  // 프로필
  profile: {
    name: "류서진",
    nameEn: "Ryu Seo Jin",
    image: "/RyuSeoJin_Black.svg",
    role: "레벨 디자이너",
    bio: "동선과 시선 유도, 플로우를 고려한 공간 디자인을 지향합니다.",
    email: "fbwls0218@gmail.com",
    linkedin: "RyuSeoJin",
    github: "RyuSeoJin",
  },
  // 첫 화면과 인사이트 맨 위에 크게 보여 줄 글 세 편 (글 주소)
  picks: [
    "wiki-analysis-hollowknight-depth-design",
    "wiki-analysis-character-background-design-of-sf",
    "wiki-study-light-colors-and-emotions",
  ],
  // 첫 화면 방명록 띠 맨 앞에 늘 붙어 있는 주인장 포스트잇
  guestbookPinned: "들러 주셔서 고마워요! 한마디 남겨 주세요.",
  blog: {
    title: "Ryu Seo Jin",
    description: "레벨 디자이너 류서진의 공부 기록과 포트폴리오",
    scheme: "light", // 처음 방문했을 때의 테마: 'light' | 'dark' | 'system'
  },
  link: "https://ryuseojin.com",
  since: 2022,
  lang: "ko-KR",

  // 댓글 저장소: GitHub Discussions (글 하나 = 토론 하나, 방명록 = "guestbook" 토론)
  // repoId·categoryId 는 공개값입니다. 방문자 로그인용 GitHub App 값은 Vercel 환경 변수에 둡니다.
  giscus: {
    enable: true,
    repo: "RyuSeoJin/Ryu-Seo-Jin-Blog",
    repoId: "R_kgDOQ6XffA",
    category: "Announcements",
    categoryId: "DIC_kwDOQ6XffM4DHZTH",
  },
  // 웹 관리자 화면 (/admin)
  cms: {
    repo: "RyuSeoJin/Ryu-Seo-Jin-Blog",
    branch: "main",
  },
}

module.exports = { CONFIG }
