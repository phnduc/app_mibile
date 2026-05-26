const authMode = (process.env.DB_AUTH_MODE || 'sql').toLowerCase();
const sql = authMode === 'windows'
  ? require('mssql/msnodesqlv8')
  : require('mssql');

function createConfig() {
  const baseConfig = {
    server: process.env.DB_SERVER,
    port: Number(process.env.DB_PORT || 1433),
    database: process.env.DB_NAME,
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false',
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000,
    },
  };

  if (authMode === 'windows') {
    return {
      ...baseConfig,
      driver: 'msnodesqlv8',
      options: {
        ...baseConfig.options,
        trustedConnection: true,
      },
      connectionString: `Server=${process.env.DB_SERVER};Database=${process.env.DB_NAME};Trusted_Connection=Yes;Driver={ODBC Driver 17 for SQL Server}`,
    };
  }

  return {
    ...baseConfig,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  };
}

const config = createConfig();

let poolPromise;

function getPool() {
  if (!poolPromise) {
    poolPromise = sql.connect(config);
  }
  return poolPromise;
}

module.exports = { sql, getPool };
