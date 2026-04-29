const test = async () => {
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': 'Bearer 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'
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-3.3-70b-instruct:free',
        messages: [{ role: 'user', content: 'Hello' }]
      })
    });
    const data = await res.json();
    console.log('API Response Success!');
    console.log(JSON.stringify(data).slice(0, 300));
  } catch (err) {
    console.error('API Test Error:', err.message);
  }
};
test();
