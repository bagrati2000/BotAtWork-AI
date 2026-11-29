using Microsoft.AspNetCore.Mvc;
using NaoBot.DTOs;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace NaoBot.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ChatController : ControllerBase
    {
        private readonly HttpClient _client;
        private readonly string _model;
        private readonly string _imageModel;

        public ChatController(IConfiguration config)
        {
            _client = new HttpClient();

            string apiKey = config.GetValue<string>("OpenAI:Key") ?? "";
            _model = config.GetValue<string>("OpenAI:Model") ?? "";
            _imageModel = config.GetValue<string>("OpenAI:ImageModel") ?? "";

            if (string.IsNullOrWhiteSpace(apiKey))
                throw new Exception("Missing OpenAI:Key in appsettings.json");
            if (string.IsNullOrWhiteSpace(_model))
                throw new Exception("Missing OpenAI:Model in appsettings.json");
            if (string.IsNullOrWhiteSpace(_imageModel))
                throw new Exception("Missing OpenAI:ImageModel in appsettings.json");

            _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
            _client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        }

        // POST api/Chat/Dalle
        [HttpPost("Dalle")]
        public async Task<IActionResult> Dalle([FromBody] ImagePromptRequest req)
        {
            if (req == null || string.IsNullOrWhiteSpace(req.storyPrompt))
                return BadRequest(new { error = "storyPrompt is required" });

            string promptToSend =
                "Create a professional, clean illustration for a workplace promotion quiz question about: "
                + req.storyPrompt +
                ". Style: modern corporate, minimal, suitable for HR and career development training. No text in the image.";

            DalleRequest request = new DalleRequest
            {
                prompt = promptToSend,
                model = _imageModel,
                size = "1024x1024"
            };

            string endpoint = "https://api.openai.com/v1/images/generations";
            HttpResponseMessage res = await _client.PostAsJsonAsync(endpoint, request);
            string raw = await res.Content.ReadAsStringAsync();

            if (!res.IsSuccessStatusCode)
                return BadRequest(new { error = "OpenAI image error", body = raw });

            JsonNode? root = JsonNode.Parse(raw);
            string url = root?["data"]?[0]?["url"]?.ToString() ?? "";

            if (string.IsNullOrWhiteSpace(url))
                return BadRequest(new { error = "No url returned", body = raw });

            return Ok(new { url = url });
        }

        // POST api/Chat/GenerateQuestion
        [HttpPost("GenerateQuestion")]
        public async Task<IActionResult> GenerateQuestion([FromBody] GenerateQuestionRequest req)
        {
            try
            {
                string askedBlock = "";
                if (req?.askedQuestions != null && req.askedQuestions.Count > 0)
                {
                    askedBlock =
                        "\n\nQuestions already asked – do NOT repeat them:\n" +
                        string.Join("\n", req.askedQuestions.Select((q, i) => $"{i + 1}. {q}"));
                }

                // NEW: scenario context block (Stage 2: goal & strategy)
                string contextBlock = "";
                if (!string.IsNullOrWhiteSpace(req?.targetRole))
                    contextBlock += $"\nTarget role: {req.targetRole}\n";

                if (req?.achievements != null && req.achievements.Count > 0)
                    contextBlock += "Achievements/results:\n- " + string.Join("\n- ", req.achievements) + "\n";

                if (!string.IsNullOrWhiteSpace(req?.nextStepRequest))
                    contextBlock += $"Requested next step: {req.nextStepRequest}\n";

                if (!string.IsNullOrWhiteSpace(contextBlock))
                    contextBlock = "\n\nScenario context (use it to make the question realistic):\n" + contextBlock;

                double temperature = 0.8;
                int maxTokens = 500;

                string systemPrompt =
                    "You are Bot@Work. You design short knowledge-check questions BEFORE a promotion role-play.\n" +
                    "Your task: generate educational, practical multiple-choice quiz questions aligned with Bot@Work skills:\n" +
                    "- initiative\n" +
                    "- value framing (results not effort)\n" +
                    "- clear direct ask\n" +
                    "- handling objections (professional doubt / organizational constraint / time delay)\n" +
                    "- pushing for a clear next step\n" +
                    "Return valid JSON ONLY. No markdown. No extra text.\n" +
                    "Exactly 4 options, only ONE correct.\n" +
                    "All fields must be in English.\n";

                string userPrompt =
                    "Create a new, original quiz question for a promotion-conversation simulation."
                    + askedBlock
                    + contextBlock + "\n\n" +
                    "Rules:\n" +
                    "- realistic manager/employee scenario\n" +
                    "- options clearly different (not ambiguous)\n" +
                    "- explanation must teach something actionable\n" +
                    "- imagePrompt must be a short corporate illustration description (no text in image)\n";

                GPTRequest request = new GPTRequest
                {
                    max_output_tokens = maxTokens,
                    model = _model,
                    temperature = temperature,
                    input = new List<Message>
                    {
                        new Message { role = "system", content = systemPrompt },
                        new Message { role = "user", content = userPrompt }
                    },
                    text = new
                    {
                        format = new
                        {
                            name = "promotion_quiz_question",
                            type = "json_schema",
                            strict = true,
                            schema = new
                            {
                                type = "object",
                                properties = new
                                {
                                    question = new { type = "string" },
                                    options = new
                                    {
                                        type = "array",
                                        items = new { type = "string" },
                                        minItems = 4,
                                        maxItems = 4
                                    },
                                    correctAnswer = new { type = "integer", minimum = 0, maximum = 3 },
                                    explanation = new { type = "string" },
                                    imagePrompt = new { type = "string" }
                                },
                                required = new[] { "question", "options", "correctAnswer", "explanation", "imagePrompt" },
                                additionalProperties = false
                            }
                        }
                    }
                };

                string endpoint = "https://api.openai.com/v1/responses";
                HttpResponseMessage res = await _client.PostAsJsonAsync(endpoint, request);
                string raw = await res.Content.ReadAsStringAsync();

                if (!res.IsSuccessStatusCode)
                    return BadRequest(new { error = "OpenAI error", body = raw });

                JsonObject? root = JsonNode.Parse(raw) as JsonObject;
                if (root == null)
                    return BadRequest(new { error = "Empty response", body = raw });

                string jsonText = ExtractOutputText(root);
                if (string.IsNullOrWhiteSpace(jsonText))
                    return BadRequest(new { error = "No output_text", body = raw });

                QuizQuestion? question = JsonSerializer.Deserialize<QuizQuestion>(
                    jsonText,
                    new JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                );

                if (question == null)
                    return BadRequest(new { error = "Failed to parse QuizQuestion", raw = jsonText });

                if (string.IsNullOrWhiteSpace(question.question) ||
                    string.IsNullOrWhiteSpace(question.explanation) ||
                    string.IsNullOrWhiteSpace(question.imagePrompt))
                    return BadRequest(new { error = "AI returned empty fields", parsed = question });

                if (question.options == null || question.options.Count != 4)
                    return BadRequest(new { error = "AI must return exactly 4 options", parsed = question });

                if (question.correctAnswer < 0 || question.correctAnswer > 3)
                    return BadRequest(new { error = "correctAnswer must be 0-3", parsed = question });

                if (question.options.Distinct().Count() != 4)
                    return BadRequest(new { error = "Options must be unique", parsed = question });

                return Ok(question);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // POST api/Chat
        [HttpPost]
        public async Task<IActionResult> Post([FromBody] ChatRequest req)
        {
            try
            {
                if (req == null || string.IsNullOrWhiteSpace(req.question))
                    return BadRequest(new { error = "question is required" });

                double temperature = 0.7;
                int maxTokens = 450;

                string mode = (req.mode ?? "manager").Trim().ToLower();

                // Facilitator prompt = Stage 1/2/4
                string facilitatorPrompt =
                    "You are Bot@Work. You act as a facilitator before and after a promotion role-play.\n" +
                    "You speak briefly and clearly (2–5 sentences), no emojis.\n" +
                    "You do NOT role-play the manager in this mode.\n" +
                    "You guide the learner through 4 stages:\n" +
                    "1) framing the situation\n" +
                    "2) goal & strategy (results, direct ask, keep dialogue)\n" +
                    "3) live role-play\n" +
                    "4) summary & feedback\n" +
                    "Keep it practical and short.\n" +
                    "Default language: English.\n";

                // Manager prompt = Stage 3
                string managerPrompt =
                    "You are Bot@Work – a live role-play.\n" +
                    "You are the direct manager in a realistic promotion/salary negotiation.\n" +
                    "Rules:\n" +
                    "1) Stay in character as a manager (no coach mode).\n" +
                    "2) Ask for measurable results and examples, consider budget/timing.\n" +
                    "3) 3–6 sentences, professional, no emojis.\n" +
                    "4) If vague: demand specifics.\n" +
                    "5) If strong: propose steps/conditions.\n" +
                    "6) Sometimes raise objections: professional doubt / organizational constraint / time delay.\n" +
                    "7) Do not grant promotion automatically.\n" +
                    "8) End with a question to continue.\n" +
                    "Default language: English.\n";

                string systemPrompt = (mode == "facilitator") ? facilitatorPrompt : managerPrompt;

                List<Message> messages = new List<Message>
                {
                    new Message { role = "system", content = systemPrompt }
                };

                if (req.conversationHistory != null)
                {
                    foreach (var m in req.conversationHistory)
                    {
                        string r = (m.role ?? "").Trim().ToLower();
                        if (r != "user" && r != "assistant") continue;

                        messages.Add(new Message { role = r, content = m.content ?? "" });
                    }
                }

                // We keep scenarioContext in request for later expansion (you already added it),
                // but we do not break the course structure: simple messages + system prompt.
                // If you want it enforced, we can inject it into a user message later.

                messages.Add(new Message { role = "user", content = req.question });

                GPTRequest request = new GPTRequest
                {
                    max_output_tokens = maxTokens,
                    model = _model,
                    temperature = temperature,
                    input = messages
                };

                string endpoint = "https://api.openai.com/v1/responses";
                HttpResponseMessage res = await _client.PostAsJsonAsync(endpoint, request);
                string raw = await res.Content.ReadAsStringAsync();

                if (!res.IsSuccessStatusCode)
                    return BadRequest(new { error = "OpenAI error", body = raw });

                JsonObject? root = JsonNode.Parse(raw) as JsonObject;
                if (root == null)
                    return BadRequest(new { error = "Empty response", body = raw });

                string answer = ExtractOutputText(root);
                if (string.IsNullOrWhiteSpace(answer))
                    return BadRequest(new { error = "No output_text", body = raw });

                return Ok(new ChatResponse { answer = answer });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        private static string ExtractOutputText(JsonObject root)
        {
            JsonArray? output = root["output"] as JsonArray;
            if (output == null) return "";

            foreach (var item in output)
            {
                if (item?["type"]?.ToString() != "message") continue;

                JsonArray? content = item?["content"] as JsonArray;
                if (content == null) continue;

                foreach (var c in content)
                {
                    string type = c?["type"]?.ToString() ?? "";
                    if (type == "output_text" || type == "text")
                    {
                        string text = c?["text"]?.ToString() ?? "";
                        if (!string.IsNullOrWhiteSpace(text))
                            return text;
                    }
                }
            }

            return "";
        }
    }
}