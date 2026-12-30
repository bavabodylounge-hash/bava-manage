/**
 * 직원 링크와 대표 링크의 지문(SHA-256). 원래 열쇠는 여기에 두지 않는다.
 * 링크를 바꾸려면 새 지문으로 고쳐 배포한다. 그 역할로 들어온 기기는 모두 로그아웃된다.
 */
export const ACCESS_KEY_HASHES = {
  staff: '24f07e42585dee64d7fc5639afc01d34132ee0a7f2bd282f65f2e1c0d84aa87a',
  owner: 'ced6f607351e9da58ab43a40b3ee1195fc9393adf4a7589c5101bedbad1a45b8',
} as const;
