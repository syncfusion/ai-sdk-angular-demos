const target = `http://127.0.0.1:${process.env.SAMPLE_AI_PROXY_PORT}`;
module.exports = { '/api/ai': { target }, '/api/ai/**': { target } };
