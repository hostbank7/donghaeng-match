-- 자동 생성 파일입니다. 직접 고치지 말고 `npm run db:seed-sql` 로 다시 만드세요.
-- 원본: src/lib/data/seed.ts
select public.reset_demo_data($seed${
  "version": 1,
  "categories": [
    {
      "id": "c-bunsik",
      "name": "분식",
      "emoji": "🍢",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-coffee",
      "name": "커피/음료",
      "emoji": "☕",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-skewer",
      "name": "닭꼬치/튀김",
      "emoji": "🍗",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-dessert",
      "name": "디저트/간식",
      "emoji": "🧁",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-meal",
      "name": "식사류(버거·덮밥)",
      "emoji": "🍔",
      "zone": "FOOD_TRUCK"
    },
    {
      "id": "c-craft",
      "name": "수공예/일반부스",
      "emoji": "🧶",
      "zone": "GENERAL"
    },
    {
      "id": "c-fashion",
      "name": "의류/잡화",
      "emoji": "👜",
      "zone": "GENERAL"
    },
    {
      "id": "c-kids",
      "name": "체험/키즈",
      "emoji": "🎈",
      "zone": "GENERAL"
    },
    {
      "id": "c-farm",
      "name": "농산물/가공식품",
      "emoji": "🥬",
      "zone": "GENERAL"
    }
  ],
  "events": [
    {
      "id": "e1",
      "name": "인천 월미도 주말 야시장",
      "region": "인천 중구",
      "venue": "월미도 문화의거리 해안산책로",
      "address": "인천 중구 월미문화로 36",
      "startDate": "2026-12-26",
      "endDate": "2026-12-26",
      "startTime": "15:00",
      "endTime": "22:00",
      "applyDeadline": "2026-12-22",
      "description": "바다를 보며 즐기는 연말 야시장. 해 질 녘 방문객이 가장 많으며, 푸드트럭은 14시까지 입차 완료해 주세요.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "waterfront"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 2
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "푸드트럭 5만원 · 일반부스 3만원 (현장 계좌이체, 확정 후 안내)",
      "createdAt": "2026-11-20T09:00:00.000Z"
    },
    {
      "id": "e2",
      "name": "송도 센트럴파크 크리스마스 마켓",
      "region": "인천 연수구",
      "venue": "송도 센트럴파크 잔디광장",
      "address": "인천 연수구 컨벤시아대로 160",
      "startDate": "2026-12-26",
      "endDate": "2026-12-27",
      "startTime": "12:00",
      "endTime": "20:00",
      "applyDeadline": "2026-12-21",
      "description": "이틀간 열리는 크리스마스 마켓. 양일 모두 참여 가능한 셀러만 신청해 주세요. 트리 점등식(18시) 진행.",
      "status": "OPEN",
      "floorPlan": {
        "sample": "park"
      },
      "quotaCountMode": "OCCUPIED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 2
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-dessert",
          "maxTeams": 2
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 5
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 3
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "푸드트럭 8만원(2일) · 일반부스 5만원(2일)",
      "createdAt": "2026-11-25T09:00:00.000Z"
    },
    {
      "id": "e3",
      "name": "일산 호수마을 아파트 알뜰장터",
      "region": "경기 고양시",
      "venue": "호수마을 5단지 지상 주차장",
      "address": "경기 고양시 일산동구 호수로 595",
      "startDate": "2027-01-09",
      "endDate": "2027-01-09",
      "startTime": "10:00",
      "endTime": "17:00",
      "applyDeadline": "2027-01-05",
      "description": "입주민 대상 생활 장터. 소음 민원 방지를 위해 발전기 사용 불가(전기 제공 부스만 이용).",
      "status": "OPEN",
      "floorPlan": {
        "sample": "apartment"
      },
      "quotaCountMode": "APPROVED",
      "quotas": [
        {
          "categoryId": "c-bunsik",
          "maxTeams": 1
        },
        {
          "categoryId": "c-coffee",
          "maxTeams": 1
        },
        {
          "categoryId": "c-skewer",
          "maxTeams": 1
        },
        {
          "categoryId": "c-meal",
          "maxTeams": 1
        },
        {
          "categoryId": "c-farm",
          "maxTeams": 4
        },
        {
          "categoryId": "c-craft",
          "maxTeams": 3
        },
        {
          "categoryId": "c-fashion",
          "maxTeams": 3
        },
        {
          "categoryId": "c-kids",
          "maxTeams": 2
        }
      ],
      "feeNote": "부스 이용료 무료 (관리사무소 협찬)",
      "createdAt": "2026-12-01T09:00:00.000Z"
    }
  ],
  "booths": [
    {
      "id": "e1-F1",
      "eventId": "e1",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 6,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "입구 정면, 380V 전기 가능"
    },
    {
      "id": "e1-F2",
      "eventId": "e1",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 20.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F3",
      "eventId": "e1",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 35,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F4",
      "eventId": "e1",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 49.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F5",
      "eventId": "e1",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 64,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e1-F6",
      "eventId": "e1",
      "number": "F-06",
      "zone": "FOOD_TRUCK",
      "x": 78.5,
      "y": 12,
      "w": 11,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "화장실 옆, 진입로 좁음(1톤 이하)"
    },
    {
      "id": "e1-G1",
      "eventId": "e1",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 10,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": true,
      "vehicleAccess": false,
      "blocked": false,
      "memo": "전기 1구(500W)"
    },
    {
      "id": "e1-G2",
      "eventId": "e1",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 26,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G3",
      "eventId": "e1",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 42,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G4",
      "eventId": "e1",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 58,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G5",
      "eventId": "e1",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 74,
      "y": 44,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G6",
      "eventId": "e1",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 10,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G7",
      "eventId": "e1",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 26,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G8",
      "eventId": "e1",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 42,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G9",
      "eventId": "e1",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 58,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e1-G10",
      "eventId": "e1",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 74,
      "y": 60,
      "w": 10,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "소화전 앞 — 이용 불가"
    },
    {
      "id": "e2-F1",
      "eventId": "e2",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 8,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "공원 동문 진입, 전기 220V"
    },
    {
      "id": "e2-F2",
      "eventId": "e2",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 25,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-F3",
      "eventId": "e2",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 42,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-F4",
      "eventId": "e2",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 59,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e2-F5",
      "eventId": "e2",
      "number": "F-05",
      "zone": "FOOD_TRUCK",
      "x": 4,
      "y": 76,
      "w": 13,
      "h": 12,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "경사로 — 고임목 필수"
    },
    {
      "id": "e2-G1",
      "eventId": "e2",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 26,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G2",
      "eventId": "e2",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 39,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G3",
      "eventId": "e2",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G4",
      "eventId": "e2",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 65,
      "y": 18,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G5",
      "eventId": "e2",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 26,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G6",
      "eventId": "e2",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 39,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G7",
      "eventId": "e2",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G8",
      "eventId": "e2",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 65,
      "y": 42,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G9",
      "eventId": "e2",
      "number": "G-09",
      "zone": "GENERAL",
      "x": 26,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G10",
      "eventId": "e2",
      "number": "G-10",
      "zone": "GENERAL",
      "x": 39,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G11",
      "eventId": "e2",
      "number": "G-11",
      "zone": "GENERAL",
      "x": 52,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e2-G12",
      "eventId": "e2",
      "number": "G-12",
      "zone": "GENERAL",
      "x": 65,
      "y": 66,
      "w": 9.5,
      "h": 11,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "무대 음향 장비 자리"
    },
    {
      "id": "e3-F1",
      "eventId": "e3",
      "number": "F-01",
      "zone": "FOOD_TRUCK",
      "x": 10,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e3-F2",
      "eventId": "e3",
      "number": "F-02",
      "zone": "FOOD_TRUCK",
      "x": 31,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e3-F3",
      "eventId": "e3",
      "number": "F-03",
      "zone": "FOOD_TRUCK",
      "x": 52,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false
    },
    {
      "id": "e3-F4",
      "eventId": "e3",
      "number": "F-04",
      "zone": "FOOD_TRUCK",
      "x": 73,
      "y": 10,
      "w": 14,
      "h": 15,
      "hasPower": true,
      "vehicleAccess": true,
      "blocked": false,
      "memo": "지하주차장 출구 옆 — 높이 2.3m 제한"
    },
    {
      "id": "e3-G1",
      "eventId": "e3",
      "number": "G-01",
      "zone": "GENERAL",
      "x": 12,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G2",
      "eventId": "e3",
      "number": "G-02",
      "zone": "GENERAL",
      "x": 32,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G3",
      "eventId": "e3",
      "number": "G-03",
      "zone": "GENERAL",
      "x": 52,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G4",
      "eventId": "e3",
      "number": "G-04",
      "zone": "GENERAL",
      "x": 72,
      "y": 48,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G5",
      "eventId": "e3",
      "number": "G-05",
      "zone": "GENERAL",
      "x": 12,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G6",
      "eventId": "e3",
      "number": "G-06",
      "zone": "GENERAL",
      "x": 32,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G7",
      "eventId": "e3",
      "number": "G-07",
      "zone": "GENERAL",
      "x": 52,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": false
    },
    {
      "id": "e3-G8",
      "eventId": "e3",
      "number": "G-08",
      "zone": "GENERAL",
      "x": 72,
      "y": 68,
      "w": 11,
      "h": 12,
      "hasPower": false,
      "vehicleAccess": false,
      "blocked": true,
      "memo": "단지 출입 동선 확보"
    }
  ],
  "applications": [
    {
      "id": "a1",
      "eventId": "e1",
      "boothId": "e1-F1",
      "sellerId": "s1",
      "categoryId": "c-bunsik",
      "businessName": "민준이네 떡볶이",
      "menus": [
        "국물떡볶이",
        "김말이튀김",
        "어묵꼬치"
      ],
      "vehicleMemo": "12가 3456 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-02T09:00:00.000Z",
      "decidedAt": "2026-12-02T15:00:00.000Z"
    },
    {
      "id": "a2",
      "eventId": "e1",
      "boothId": "e1-F2",
      "sellerId": "s2",
      "categoryId": "c-coffee",
      "businessName": "서연 커피트럭",
      "menus": [
        "아메리카노",
        "뱅쇼",
        "유자차"
      ],
      "vehicleMemo": "34나 5678 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-03T09:00:00.000Z",
      "decidedAt": "2026-12-03T15:00:00.000Z"
    },
    {
      "id": "a3",
      "eventId": "e1",
      "boothId": "e1-F4",
      "sellerId": "s9",
      "categoryId": "c-coffee",
      "businessName": "세진 레모네이드",
      "menus": [
        "수제 레모네이드",
        "자몽에이드",
        "핫초코"
      ],
      "vehicleMemo": "22사 3344 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-14T09:00:00.000Z"
    },
    {
      "id": "a4",
      "eventId": "e1",
      "boothId": "e1-G1",
      "sellerId": "s4",
      "categoryId": "c-craft",
      "businessName": "유나공방",
      "menus": [
        "라탄 소품",
        "마크라메 키링",
        "드림캐처"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-04T09:00:00.000Z",
      "decidedAt": "2026-12-04T15:00:00.000Z"
    },
    {
      "id": "a5",
      "eventId": "e1",
      "boothId": "e1-G2",
      "sellerId": "s8",
      "categoryId": "c-craft",
      "businessName": "소희 핸드메이드",
      "menus": [
        "뜨개 인형",
        "손거울",
        "비즈 팔찌"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a6",
      "eventId": "e1",
      "boothId": "e1-G3",
      "sellerId": "s11",
      "categoryId": "c-fashion",
      "businessName": "바다빛 액세서리",
      "menus": [
        "조개 귀걸이",
        "은반지",
        "헤어핀"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-05T09:00:00.000Z",
      "decidedAt": "2026-12-05T15:00:00.000Z"
    },
    {
      "id": "a7",
      "eventId": "e1",
      "boothId": "e1-G5",
      "sellerId": "s10",
      "categoryId": "c-craft",
      "businessName": "노을 캔들",
      "menus": [
        "소이 캔들",
        "디퓨저",
        "석고 방향제"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-06T09:00:00.000Z",
      "decidedAt": "2026-12-06T15:00:00.000Z"
    },
    {
      "id": "a8",
      "eventId": "e2",
      "boothId": "e2-F1",
      "sellerId": "s3",
      "categoryId": "c-skewer",
      "businessName": "불꽃 닭꼬치",
      "menus": [
        "소금 닭꼬치",
        "양념 닭꼬치",
        "감자튀김"
      ],
      "vehicleMemo": "56다 7890 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-13T09:00:00.000Z"
    },
    {
      "id": "a9",
      "eventId": "e2",
      "boothId": "e2-F2",
      "sellerId": "s12",
      "categoryId": "c-bunsik",
      "businessName": "산타 어묵",
      "menus": [
        "부산어묵",
        "떡꼬치",
        "핫바"
      ],
      "vehicleMemo": "33아 4455 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-05T09:00:00.000Z",
      "decidedAt": "2026-12-05T15:00:00.000Z"
    },
    {
      "id": "a10",
      "eventId": "e2",
      "boothId": "e2-G1",
      "sellerId": "s13",
      "categoryId": "c-craft",
      "businessName": "트리 오너먼트 공방",
      "menus": [
        "트리 오너먼트",
        "리스",
        "크리스마스 카드"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-06T09:00:00.000Z",
      "decidedAt": "2026-12-06T15:00:00.000Z"
    },
    {
      "id": "a11",
      "eventId": "e2",
      "boothId": "e2-G2",
      "sellerId": "s14",
      "categoryId": "c-fashion",
      "businessName": "겨울 니트샵",
      "menus": [
        "니트 목도리",
        "털모자",
        "장갑"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": "a12",
      "eventId": "e2",
      "boothId": "e2-G4",
      "sellerId": "s8",
      "categoryId": "c-craft",
      "businessName": "소희 핸드메이드",
      "menus": [
        "뜨개 인형"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "REJECTED",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "decidedAt": "2026-12-08T15:00:00.000Z",
      "rejectReason": "판매 품목 사진 미제출 및 동일 품목 셀러 다수. 다른 지점 행사 신청을 권장드립니다."
    },
    {
      "id": "a13",
      "eventId": "e3",
      "boothId": "e3-F1",
      "sellerId": "s1",
      "categoryId": "c-bunsik",
      "businessName": "민준이네 떡볶이",
      "menus": [
        "국물떡볶이",
        "순대",
        "튀김"
      ],
      "vehicleMemo": "12가 3456 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "APPROVED",
      "createdAt": "2026-12-07T09:00:00.000Z",
      "decidedAt": "2026-12-07T15:00:00.000Z"
    },
    {
      "id": "a14",
      "eventId": "e3",
      "boothId": "e3-F2",
      "sellerId": "s2",
      "categoryId": "c-coffee",
      "businessName": "서연 커피트럭",
      "menus": [
        "아메리카노",
        "카페라떼",
        "자몽티"
      ],
      "vehicleMemo": "34나 5678 / 1톤 트럭, 전기 필요",
      "docs": {
        "businessLicense": true,
        "healthCert": true,
        "insurance": true,
        "vehicleReg": true
      },
      "status": "PENDING",
      "createdAt": "2026-12-12T09:00:00.000Z"
    },
    {
      "id": "a15",
      "eventId": "e3",
      "boothId": "e3-G1",
      "sellerId": "s15",
      "categoryId": "c-farm",
      "businessName": "햇살농장",
      "menus": [
        "유기농 사과",
        "수제 잼",
        "쌀 조청"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "APPROVED",
      "createdAt": "2026-12-08T09:00:00.000Z",
      "decidedAt": "2026-12-08T15:00:00.000Z"
    },
    {
      "id": "a16",
      "eventId": "e3",
      "boothId": "e3-G3",
      "sellerId": "s4",
      "categoryId": "c-craft",
      "businessName": "유나공방",
      "menus": [
        "라탄 바구니",
        "마크라메",
        "코스터"
      ],
      "docs": {
        "businessLicense": true,
        "healthCert": false,
        "insurance": true,
        "vehicleReg": false
      },
      "status": "PENDING",
      "createdAt": "2026-12-14T09:00:00.000Z"
    }
  ],
  "sellers": [
    {
      "id": "s1",
      "ownerName": "김민준",
      "businessName": "민준이네 떡볶이",
      "businessNumber": "123-45-10001",
      "phone": "010-1037-2113",
      "defaultCategoryId": "c-bunsik",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "12가 3456"
    },
    {
      "id": "s2",
      "ownerName": "이서연",
      "businessName": "서연 커피트럭",
      "businessNumber": "123-45-10002",
      "phone": "010-1074-2226",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "34나 5678"
    },
    {
      "id": "s3",
      "ownerName": "박지훈",
      "businessName": "불꽃 닭꼬치",
      "businessNumber": "123-45-10003",
      "phone": "010-1111-2339",
      "defaultCategoryId": "c-skewer",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "56다 7890"
    },
    {
      "id": "s4",
      "ownerName": "최유나",
      "businessName": "유나공방",
      "businessNumber": "123-45-10004",
      "phone": "010-1148-2452",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s5",
      "ownerName": "정하늘",
      "businessName": "하늘 츄러스",
      "businessNumber": "123-45-10005",
      "phone": "010-1185-2565",
      "defaultCategoryId": "c-dessert",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "78라 1234"
    },
    {
      "id": "s6",
      "ownerName": "강도윤",
      "businessName": "도윤 분식트럭",
      "businessNumber": "123-45-10006",
      "phone": "010-1222-2678",
      "defaultCategoryId": "c-bunsik",
      "penalty": {
        "warningCount": 1,
        "noShowCount": 0,
        "restricted": false,
        "history": [
          {
            "id": "p1",
            "type": "WARNING",
            "date": "2026-11-08",
            "memo": "철수 시간 미준수(30분 초과)"
          }
        ]
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "90마 4321"
    },
    {
      "id": "s7",
      "ownerName": "윤재석",
      "businessName": "재석 커피",
      "businessNumber": "123-45-10007",
      "phone": "010-1259-2791",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 1,
        "noShowCount": 2,
        "restricted": true,
        "restrictedUntil": "2027-02-28",
        "history": [
          {
            "id": "p5",
            "type": "RESTRICT",
            "date": "2026-11-23",
            "memo": "노쇼 2회 — 3개월 입점 제한"
          },
          {
            "id": "p4",
            "type": "NO_SHOW",
            "date": "2026-11-22",
            "memo": "청라 호수공원 마켓 무단 불참"
          },
          {
            "id": "p3",
            "type": "WARNING",
            "date": "2026-11-01",
            "memo": "당일 오전 취소 통보"
          },
          {
            "id": "p2",
            "type": "NO_SHOW",
            "date": "2026-10-18",
            "memo": "부평 가을장터 무단 불참"
          }
        ]
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "11바 2233"
    },
    {
      "id": "s8",
      "ownerName": "한소희",
      "businessName": "소희 핸드메이드",
      "businessNumber": "123-45-10008",
      "phone": "010-1296-2904",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s9",
      "ownerName": "오세진",
      "businessName": "세진 레모네이드",
      "businessNumber": "123-45-10009",
      "phone": "010-1333-3017",
      "defaultCategoryId": "c-coffee",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "22사 3344"
    },
    {
      "id": "s10",
      "ownerName": "서지아",
      "businessName": "노을 캔들",
      "businessNumber": "123-45-10010",
      "phone": "010-1370-3130",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s11",
      "ownerName": "문태오",
      "businessName": "바다빛 액세서리",
      "businessNumber": "123-45-10011",
      "phone": "010-1407-3243",
      "defaultCategoryId": "c-fashion",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s12",
      "ownerName": "임하준",
      "businessName": "산타 어묵",
      "businessNumber": "123-45-10012",
      "phone": "010-1444-3356",
      "defaultCategoryId": "c-bunsik",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z",
      "vehicleNo": "33아 4455"
    },
    {
      "id": "s13",
      "ownerName": "배수아",
      "businessName": "트리 오너먼트 공방",
      "businessNumber": "123-45-10013",
      "phone": "010-1481-3469",
      "defaultCategoryId": "c-craft",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s14",
      "ownerName": "신우진",
      "businessName": "겨울 니트샵",
      "businessNumber": "123-45-10014",
      "phone": "010-1518-3582",
      "defaultCategoryId": "c-fashion",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    },
    {
      "id": "s15",
      "ownerName": "조은비",
      "businessName": "햇살농장",
      "businessNumber": "123-45-10015",
      "phone": "010-1555-3695",
      "defaultCategoryId": "c-farm",
      "penalty": {
        "warningCount": 0,
        "noShowCount": 0,
        "restricted": false,
        "history": []
      },
      "createdAt": "2026-10-01T00:00:00.000Z"
    }
  ]
}$seed$::jsonb);
