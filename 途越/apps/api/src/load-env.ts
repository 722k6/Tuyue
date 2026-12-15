try {
  process.loadEnvFile();
} catch {
  // .env 不存在时使用系统环境变量
}
