using System.Collections.Generic;

namespace NaoBot.DTOs
{
    public class GenerateQuestionRequest
    {
        public List<string>? askedQuestions { get; set; }
        public string? targetRole { get; set; }
        public List<string>? achievements { get; set; }
        public string? nextStepRequest { get; set; }
    }
}