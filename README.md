# OyemeBien - Real-time Audio Enhancement & Meeting Assistant

## 📋 Project Overview

**OyemeBien** is a desktop application that acts as an intelligent audio processing layer for video calls and meetings. It intercepts audio from the user's microphone, applies real-time AI-powered enhancements, and outputs professional-quality audio to meeting platforms while providing live transcription and meeting intelligence.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   User's Mic    │───▶│  OyemeBien App  │───▶│ Meeting Platform│
│                 │    │                 │    │ (Zoom/Teams/etc)│
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   AI Dashboard  │
                       │   - Audio Stats │
                       │   - Transcripts │
                       │   - Meeting Intel│
                       └─────────────────┘
```

## 🎯 Core Features

### Phase 1: Audio Enhancement (MVP)
- [x] Virtual audio device creation
- [x] Real-time audio monitoring
- [x] Basic noise cancellation
- [x] Volume normalization
- [x] Quality scoring system

### Phase 2: AI Processing
- [ ] Advanced noise reduction using ML
- [ ] Packet loss recovery with audio prediction
- [ ] Echo cancellation
- [ ] Real-time transcription
- [ ] Speaker identification

### Phase 3: Meeting Intelligence
- [ ] Live meeting dashboard
- [ ] Automatic action item extraction
- [ ] Meeting summaries
- [ ] Sentiment analysis
- [ ] Engagement metrics

## 🛠️ Technology Stack

**Frontend:**
- Electron (Cross-platform desktop app)
- React + TypeScript
- Tailwind CSS
- Real-time WebSocket connections

**Audio Processing:**
- Web Audio API
- WebRTC
- Native audio drivers (PortAudio/ASIO)
- ML models: RNNoise, Custom trained models

**Backend Services:**
- Node.js/Express
- WebSocket server
- SQLite for local storage
- Optional cloud sync service

**AI/ML Stack:**
- TensorFlow.js for browser-based ML
- Whisper (OpenAI) for transcription
- Custom audio enhancement models
- Local inference preferred for privacy

## 📁 Project Structure

```
oyemebien/
├── docs/                    # Documentation
│   ├── requirements/        # Detailed requirements
│   ├── architecture/        # Technical architecture
│   └── api/                # API specifications
├── src/
│   ├── main/               # Electron main process
│   ├── renderer/           # React frontend
│   ├── audio/              # Audio processing modules
│   ├── ai/                 # ML models and inference
│   └── utils/              # Shared utilities
├── tests/
├── scripts/                # Build and deployment scripts
└── resources/              # Assets and configurations
```

## 🚀 Getting Started for AI Agents

1. **Read the requirements**: Start with `/docs/requirements/` folder
2. **Check the backlog**: Review `/docs/BACKLOG.md` for available tasks
3. **Understand the architecture**: Review `/docs/architecture/` folder
4. **Pick a task**: Choose from backlog, update status to "In Progress"
5. **Implement**: Create/modify code following the specifications
6. **Test**: Ensure functionality works as specified
7. **Update backlog**: Mark task as "Completed" with implementation notes

## 📝 Development Guidelines

### For AI Agents:
- **Always read related requirements** before starting a task
- **Update task status** in BACKLOG.md when starting/completing
- **Follow TypeScript strict mode** conventions
- **Include comprehensive error handling**
- **Write unit tests** for new functionality
- **Document any assumptions** or design decisions
- **Use descriptive commit messages** following conventional commits

### Code Quality Standards:
- ESLint + Prettier configuration
- 90%+ test coverage for core features
- Type safety (no `any` types)
- Performance monitoring for audio processing
- Memory leak prevention (critical for real-time processing)

## 🔐 Privacy & Security

- **Local-first processing**: All audio enhancement happens on-device
- **No cloud audio storage**: Audio never leaves the user's machine
- **Opt-in cloud features**: Transcription/summaries only if user consents
- **End-to-end encryption**: For any cloud sync features
- **GDPR/SOC2 compliance**: For enterprise features

## 📊 Success Metrics

- **Audio latency**: <20ms end-to-end processing
- **CPU usage**: <5% on modern hardware during processing
- **Memory footprint**: <200MB RAM usage
- **Audio quality improvement**: 80%+ satisfaction in user testing
- **Compatibility**: Works with 95% of common microphones/headsets

## 🆘 Common Issues for AI Agents

1. **Audio device permissions**: Handle OS-level permissions gracefully
2. **Real-time constraints**: Prioritize low-latency over perfect quality
3. **Cross-platform differences**: Audio APIs vary between macOS/Windows/Linux
4. **Memory management**: Audio buffers can cause memory leaks if not handled properly
5. **Error recovery**: Audio streams can fail, implement robust reconnection logic

## 📚 Key Documentation Files

- `BACKLOG.md` - Task tracking and status
- `requirements/CORE_FEATURES.md` - Detailed feature specifications
- `requirements/AUDIO_PROCESSING.md` - Audio engine requirements
- `requirements/UI_UX.md` - User interface specifications
- `architecture/SYSTEM_DESIGN.md` - Technical architecture
- `architecture/DATA_FLOW.md` - Data and audio flow diagrams
- `api/AUDIO_API.md` - Audio processing API specifications

---

**For AI Agents**: Start by reading `BACKLOG.md` to see available tasks, then dive into the specific requirement documents for context before implementing.