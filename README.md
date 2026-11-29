
# Bot@Work – AI-Powered Career Conversation Simulator

![.NET](https://img.shields.io/badge/.NET-6-512BD4?logo=dotnet)
![C#](https://img.shields.io/badge/Language-C%23-239120)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![OpenAI](https://img.shields.io/badge/OpenAI-API-412991?logo=openai)
![GPT](https://img.shields.io/badge/GPT-4.1%20nano-10a37f)
![DALL-E](https://img.shields.io/badge/DALL--E-2-FF6F00)
![Bootstrap](https://img.shields.io/badge/Bootstrap-7952B3?logo=bootstrap&logoColor=white)
![Status](https://img.shields.io/badge/Status-Completed-brightgreen)


## 🌐 Live Demo

[Launch the Application – Frontend Demo](https://bagrati2000.github.io/BotAtWork-AI/)

> **Note:** The live demo is a static frontend preview hosted on GitHub Pages. AI-powered features require the ASP.NET Core backend and a valid OpenAI API key.
>
> The complete frontend, backend, prompt engineering, and OpenAI integration source code are available in this repository.


## 📖 About the Project

Bot@Work is an AI-powered interactive learning application designed to help employees develop professional communication and career advancement skills through realistic workplace simulations.

The application allows users to practice promotion and salary negotiation conversations with an AI-generated virtual manager, receive dynamically generated knowledge assessments, and obtain personalized feedback.

Developed as part of the B.A. in Learning Technologies at HIT – Holon Institute of Technology.

The platform combines full-stack web development, generative AI, prompt engineering, and instructional design to deliver an interactive learning experience.

## 👨‍💻 My Role – Full-Stack Developer

I was responsible for the entire software development and AI integration of the application, including:

- Frontend development and interactive UI implementation
- Backend development using C# and ASP.NET Core
- REST API development
- OpenAI API integration
- Prompt engineering and AI behavior configuration
- Dynamic AI-powered question generation
- Structured JSON response handling and validation
- AI-powered image generation
- Conversational history management
- Interactive role-play simulation
- Personalized AI-generated feedback
- System architecture and application logic

## 🎯 Project Objectives

- Develop professional communication skills.
- Improve confidence in career advancement conversations.
- Practice salary and promotion negotiations.
- Learn how to communicate measurable achievements.
- Develop strategies for handling managerial objections.
- Practice making clear and actionable requests.
- Provide personalized learning through generative AI.

## 🚀 Key Features

### AI-Powered Knowledge Assessment

- Dynamically generated multiple-choice questions
- Personalized questions based on the user's career goals
- Context-aware scenario generation
- Four answer options with one correct answer
- Immediate feedback and educational explanations
- Previously asked question tracking
- AI-generated illustrations for quiz scenarios

### AI-Powered Conversation Simulation

- Interactive role-play with a virtual manager
- Contextual conversation history
- Realistic workplace scenarios
- Dynamic AI-generated responses
- Promotion and salary negotiation practice
- Managerial objections and professional challenges
- Separate facilitator and manager AI modes

### Personalized AI Feedback

- Self-assessment questionnaires
- Feedback on communication clarity
- Evaluation of value framing
- Feedback on handling objections
- Identification of strengths
- Personalized improvement recommendations
- Actionable goals for future practice
- Restartable simulation experience

### AI Image Generation

- Dynamic illustration generation using DALL-E 2
- Scenario-based image prompts
- Contextual visual learning materials
- Integration with AI-generated quiz questions

## 🤖 Generative AI Integration

The application integrates OpenAI models through REST API requests handled by the ASP.NET Core backend.

### GPT-4.1 nano

Used for:

- Generating knowledge assessment questions
- Simulating realistic managerial conversations
- Generating contextual responses
- Providing personalized learning feedback
- Supporting facilitator and manager roles

### DALL-E 2

Used in the original implementation for:

- Generating contextual workplace illustrations
- Supporting visual learning experiences
- Creating images based on dynamically generated prompts

### Prompt Engineering

Custom system and user prompts define the behavior of the AI throughout the learning experience.

The implementation includes:

- Role-based system prompts
- Contextual prompt construction
- Conversation history integration
- Scenario-specific instructions
- Response length and format constraints
- Temperature and output token configuration
- Structured feedback instructions
- JSON Schema-based structured outputs

### Structured AI Responses

AI-generated quiz questions use a strict JSON schema containing:

- Question
- Answer options
- Correct answer index
- Educational explanation
- Image generation prompt

The backend validates the generated response before returning it to the frontend.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Framework | .NET 6 |
| Backend | C#, ASP.NET Core Web API |
| Frontend | HTML5, CSS3, JavaScript |
| UI Framework | Bootstrap |
| API Architecture | REST API |
| Generative AI | OpenAI API |
| Language Model | GPT-4.1 nano |
| Image Generation | DALL-E 2 |
| AI Techniques | Prompt Engineering, Contextual Generation |
| Structured Outputs | JSON Schema |
| HTTP Communication | HttpClient, Fetch API |
| Serialization | System.Text.Json |
| API Documentation | Swagger / OpenAPI |

## 🏗️ System Architecture

```text
User Interface
HTML / CSS / JavaScript / Bootstrap
                |
            Fetch API
                |
        ASP.NET Core Web API
          ChatController
                |
      Prompt Engineering Layer
                |
             HttpClient
                |
            OpenAI API
           /          \
 GPT-4.1 nano        DALL-E 2
           \          /
          AI Responses
                |
   JSON Parsing and Validation
                |
        Interactive UI
```

### Frontend

Responsible for the interactive learning interface, simulation stages, question rendering, chat interactions, progress tracking, and feedback presentation.

### Backend

Responsible for API endpoints, prompt construction, OpenAI communication, JSON parsing, response validation, and error handling.

### AI Integration

Connects the application to OpenAI services for language generation, contextual conversations, structured knowledge assessments, and image generation.

## 🔄 Learning Simulation Workflow

The application follows a four-stage learning process.

### Stage 1 – Framing the Situation

The learner is introduced to the workplace scenario and the challenges associated with professional career conversations.

### Stage 2 – Goal & Strategy

The learner defines a target role, measurable achievements, and a requested next step.

The AI generates contextual knowledge assessment questions based on this information.

### Stage 3 – Live Role-Play

The learner participates in an interactive conversation with an AI-generated manager.

The virtual manager asks questions, challenges arguments, raises objections, and encourages specific examples and actionable next steps.

### Stage 4 – Summary & Feedback

The learner completes a self-assessment and receives AI-generated feedback, including a strength, an improvement area, and a specific future practice goal.

## 🔌 REST API Endpoints

| Method | Endpoint | Responsibility |
|---|---|---|
| POST | /api/Chat | AI conversation and personalized feedback |
| POST | /api/Chat/GenerateQuestion | Dynamic quiz question generation |
| POST | /api/Chat/Dalle | AI-generated illustrations |

The backend communicates with the following OpenAI API endpoints:

- `/v1/responses`
- `/v1/images/generations`

## 📁 Project Structure

```text
BotAtWork-AI/
|
├── Controllers/
│   └── ChatController.cs
|
├── DTOs/
│   ├── ChatRequest.cs
│   ├── ChatResponse.cs
│   ├── ConversationMessage.cs
│   ├── DalleRequest.cs
│   ├── GenerateQuestionRequest.cs
│   ├── GPTRequest.cs
│   ├── ImagePromptRequest.cs
│   ├── Message.cs
│   └── QuizQuestion.cs
|
├── Properties/
│   └── launchSettings.json
|
├── wwwroot/
│   ├── assets/
│   │   ├── icons/
│   │   └── images/
│   ├── css/
│   │   ├── bootstrap.rtl.min.css
│   │   └── style.css
│   ├── js/
│   │   └── simulation.js
│   └── index.html
|
├── appsettings.json
├── appsettings.Development.json
├── NaoBot.csproj
├── Program.cs
├── .gitignore
└── README.md
```

## ⚙️ Running the Application Locally

### Prerequisites

- A compatible .NET SDK
- An OpenAI API account
- A valid OpenAI API key
- Access to supported AI models

### Clone the Repository

```bash
git clone https://github.com/bagrati2000/BotAtWork-AI.git
cd BotAtWork-AI
```

### Configure OpenAI

The repository uses placeholder API credentials.

Configure your personal API key locally using environment variables or .NET User Secrets.

Never commit actual API keys to GitHub.

The original model configuration is:

```json
{
  "OpenAI": {
    "Key": "YOUR_OPENAI_API_KEY",
    "Model": "gpt-4.1-nano",
    "ImageModel": "dall-e-2"
  }
}
```

### Restore and Run

```bash
dotnet restore
dotnet run
```

Open the local application URL displayed in the terminal.

Swagger API documentation is available in development mode.

### Compatibility Notes

This academic project preserves its original .NET 6 implementation and AI model configuration.

A supported .NET version and compatible AI models are recommended for future development.

The application requires valid API credentials, and OpenAI API usage may incur charges.

Public deployment would require additional authentication, rate limiting, and usage controls.

## 💻 Development Skills Demonstrated

- Full-Stack Web Development
- Generative AI Integration
- Large Language Model Integration
- Prompt Engineering
- AI Application Development
- REST API Development
- Object-Oriented Programming (OOP)
- Asynchronous Programming
- Structured JSON Outputs
- JSON Parsing and Validation
- Conversational AI
- AI Image Generation
- Context-Aware Prompt Construction
- Interactive Learning Systems
- Client-Server Architecture
- UI/UX Implementation

## 👥 Project Team

- **Bagrati Iobidze – Full-Stack Development & AI Integration**
- Anton Blyakher
- Anastasia Shlomov

## 🎓 Academic Information

- **Institution:** HIT – Holon Institute of Technology
- **Faculty:** Learning Technologies
- **Degree:** B.A. in Learning Technologies
- **Project Type:** AI-Powered Interactive Learning Application
