namespace NaoBot.DTOs
{
    public class ChatRequest
    {
        public string question { get; set; } = "";
        public List<ConversationMessage>? conversationHistory { get; set; }
        public string mode { get; set; } = "manager"; // "facilitator" | "manager"
        public object? scenarioContext { get; set; }  // targetRole, achievements, nextStepRequest
    }
}