using System.Collections.Generic;

namespace NaoBot.DTOs
{
    public class QuizQuestion
    {
        public string question { get; set; } = "";
        public List<string> options { get; set; } = new();
        public int correctAnswer { get; set; }
        public string explanation { get; set; } = "";
        public string imagePrompt { get; set; } = "";
    }
}