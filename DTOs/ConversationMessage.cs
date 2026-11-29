namespace NaoBot.DTOs
{
    public class ConversationMessage
    {
        public string role { get; set; } = "";     // user / assistant
        public string content { get; set; } = "";
    }
}