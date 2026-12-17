#!/usr/bin/env node
// 관리자 비밀번호 해시 생성기
// 사용법: node scripts/hash-password.mjs "사용할-비밀번호"
import crypto from "node:crypto";

const password = process.argv[2];

if (!password || password.length < 10) {
  console.error('사용법: node scripts/hash-password.mjs "10자 이상 비밀번호"');
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(password, salt, 64);

console.log(`scrypt$${salt.toString("hex")}$${hash.toString("hex")}`);
