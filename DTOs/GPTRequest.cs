using System.Collections.Generic;

namespace NaoBot.DTOs
{
    public class GPTRequest
    {
        public int max_output_tokens { get; set; }
        public string model { get; set; } = "";
        public double temperature { get; set; }
        public List<Message> input { get; set; } = new();
        public object? text { get; set; }
    }
}