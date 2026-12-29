import React, { useState, useEffect, useRef } from 'react';
// Ported for WDNR 66.6 FM / Dirttt Nap News: Firebase replaced by on-device storage (same paths and shapes).
import { db as localDb, userId as localUserId, APP_ID, collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot,
  getGeminiKey, setGeminiKey, geminiUrl, NO_KEY_NOTE } from './local-store.js';

// Lucide React Icons for a clean UI
import {
  Files,
  Calendar,
  Image,
  ClipboardList,
  Settings,
  Sun,
  Moon,
  Mic,
  Camera,
  Video,
  Type,
  Radio,
  PlusCircle, // For Add button
  Edit, // For Edit button
  Trash2, // For Delete button
  XCircle, // For Close button in modal
  FileImage, // For Image attachment icon
  FileAudio, // For Audio attachment icon
  FileVideo, // For Video attachment icon
  ChevronLeft, // For Calendar navigation
  ChevronRight, // For Calendar navigation
  Plus, // For adding event on specific day
  ScanText, // For OCR
  Volume2, // For Play TTS
  VolumeX, // For Stop TTS
  Newspaper, // For News Release
  NotebookText, // For Hot News Checkpoints
  Sparkles, // For AI features
  ArrowLeft,
  KeyRound
  ,CloudFog
} from 'lucide-react';
import PalorTricks from './PalorTricks.jsx';

// Local date helpers (the original used UTC, which shifts dates by a day in some time zones)
const pad2 = (n) => String(n).padStart(2, '0');
const localDateString = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const localDateTimeString = (d) => `${localDateString(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

// Main App Component
const App = () => {
  // State for active navigation section
  // Palor Tricks n Smoke Screens is the front desk; a #hash (e.g. #forms) opens another section directly.
  const NEWSROOM_SECTIONS = ['palor-tricks', 'forms', 'calendar', 'media-library', 'assignments', 'settings'];
  const [activeSection, setActiveSection] = useState(() => {
    const h = (typeof window !== 'undefined' ? window.location.hash : '').replace('#', '');
    return NEWSROOM_SECTIONS.includes(h) ? h : 'palor-tricks';
  });
  // State for dark mode
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Firebase states
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [loadingFirebase, setLoadingFirebase] = useState(true);

  // Hot Contacts Form states
  const [contacts, setContacts] = useState([]);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [currentContact, setCurrentContact] = useState(null); // For editing
  const [contactFormFields, setContactFormFields] = useState({
    publicationName: '',
    editor: '',
    contactInfo: '',
    deadlines: '',
    acceptsFreelancers: false,
    imageFileName: '', // To store the name of the attached image file
    audioFileName: '', // To store the name of the attached audio file
    videoFileName: '', // To store the name of the attached video file
  });
  // States to hold actual File objects for client-sided previews (for contacts)
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [selectedAudioFile, setSelectedAudioFile] = useState(null);
  const [selectedVideoFile, setSelectedVideoFile] = useState(null);

  const [isDeletingContact, setIsDeletingContact] = useState(false); // State to manage delete confirmation modal
  const [contactToDelete, setContactToDelete] = useState(null); // Contact currently slated for deletion
  const [contactsLoading, setContactsLoading] = useState(false); // Loading state for contacts data

  // Calendar/Events states
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  // FIX: Initialize currentYear using useState
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [events, setEvents] = useState([]);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [currentEvent, setCurrentEvent] = useState(null); // For editing events
  const [eventFormFields, setEventFormFields] = useState({
    title: '',
    date: '',
    time: '',
    location: '',
    pressApprovalContact: '',
    description: '',
  });
  const [isDeletingEvent, setIsDeletingEvent] = useState(false); // State to manage event delete confirmation
  const [eventToDelete, setEventToDelete] = useState(null); // Event currently slated for deletion
  const [eventsLoading, setEventsLoading] = useState(false); // Loading state for events data

  // OCR states
  const [ocrImageFile, setOcrImageFile] = useState(null);
  const [ocrExtractedText, setOcrExtractedText] = useState('');
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [ocrError, setOcrError] = useState('');

  // Press Assignment Planning Guide states
  const [assignments, setAssignments] = useState([]);
  const [isAssignmentModalOpen, setIsAssignmentModalOpen] = useState(false);
  const [currentAssignment, setCurrentAssignment] = useState(null);
  const [assignmentFormFields, setAssignmentFormFields] = useState({
    title: '',
    assignedTo: '',
    dueDate: '',
    status: 'Pending', // Default status for assignments
    priority: 'Medium', // Default priority
    description: '', // Comprehensive description
  });
  const [isDeletingAssignment, setIsDeletingAssignment] = useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = useState(null);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);

  // Voice-to-Text States
  const [isRecording, setIsRecording] = useState(false);
  const [transcribedText, setTranscribedText] = useState('');
  const recognitionRef = useRef(null); // Use useRef to hold the SpeechRecognition object

  // Text-to-Speech States
  const [ttsInput, setTtsInput] = useState('Welcome to Dirttt Nap News on WDNR 66.6 FM.');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsVoices, setTtsVoices] = useState([]);
  const [selectedTtsVoice, setSelectedTtsVoice] = useState('');
  const synth = typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null;

  // Reporter's Instant News Release States
  const [newsReleases, setNewsReleases] = useState([]);
  const [isNewsReleaseModalOpen, setIsNewsReleaseModalOpen] = useState(false);
  const [currentNewsRelease, setCurrentNewsRelease] = useState(null);
  const [newsReleaseFormFields, setNewsReleaseFormFields] = useState({
    headline: '',
    dateline: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    releaseDate: '',
    body: '',
  });
  const [isDeletingNewsRelease, setIsDeletingNewsRelease] = useState(false);
  const [newsReleaseToDelete, setNewsReleaseToDelete] = useState(null);
  const [newsReleasesLoading, setNewsReleasesLoading] = useState(false);
  const [isGeneratingNewsReleaseBody, setIsGeneratingNewsReleaseBody] = useState(false); // For AI drafting
  const [aiNote, setAiNote] = useState('');
  const [geminiKeyInput, setGeminiKeyInput] = useState('');
  const [hasGeminiKey, setHasGeminiKey] = useState(() => !!getGeminiKey());

  // Hot News Checkpoints States
  const [hotNewsCheckpoints, setHotNewsCheckpoints] = useState([]);
  const [isHotNewsCheckpointModalOpen, setIsHotNewsCheckpointModalOpen] = useState(false);
  const [currentHotNewsCheckpoint, setCurrentHotNewsCheckpoint] = useState(null);
  const [hotNewsCheckpointFormFields, setHotNewsCheckpointFormFields] = useState({
    topic: '',
    keyFacts: '',
    sourcesConsulted: '',
    urgencyLevel: 'Medium', // Default urgency
    nextSteps: '',
    dateTimeCaptured: '',
  });
  const [isDeletingHotNewsCheckpoint, setIsDeletingHotNewsCheckpoint] = useState(false);
  const [hotNewsCheckpointToDelete, setHotNewsCheckpointToDelete] = useState(null);
  const [hotNewsCheckpointsLoading, setHotNewsCheckpointsLoading] = useState(false);


  // Effect to handle Firebase initialization and authentication
  useEffect(() => {
    // Everything is stored on this device; there is nothing to sign in to.
    setDb(localDb);
    setUserId(localUserId);
    setIsAuthReady(true);
    setLoadingFirebase(false);
  }, []); // Empty dependency array ensures this runs once on mount

  // Effect to fetch contacts from Firestore once Firebase is ready and userId is available
  useEffect(() => {
    if (db && userId && isAuthReady) {
      setContactsLoading(true);
      const appId = APP_ID;
      // Firestore collection path for private user data
      const contactsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/hotContacts`);
      
      // Set up real-time listener for contacts
      const unsubscribe = onSnapshot(contactsCollectionRef, (snapshot) => {
        const contactsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setContacts(contactsData);
        setContactsLoading(false);
      }, (error) => {
        console.error("Error fetching contacts:", error);
        setContactsLoading(false);
      });

      // Cleanup listener on component unmount or when dependencies change
      return () => unsubscribe();
    }
  }, [db, userId, isAuthReady]); // Re-run when db, userId, or isAuthReady changes

  // Effect to fetch events from Firestore once Firebase is ready and userId is available
  useEffect(() => {
    if (db && userId && isAuthReady) {
      setEventsLoading(true);
      const appId = APP_ID;
      // Firestore collection path for private user data
      const eventsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/events`);
      
      // Set up real-time listener for events
      const unsubscribe = onSnapshot(eventsCollectionRef, (snapshot) => {
        const eventsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setEvents(eventsData);
        setEventsLoading(false);
      }, (error) => {
        console.error("Error fetching events:", error);
        setEventsLoading(false);
      });

      // Cleanup listener on component unmount or when dependencies change
      return () => unsubscribe();
    }
  }, [db, userId, isAuthReady]); // Re-run when db, userId, or isAuthReady changes

  // Effect to fetch assignments from Firestore once Firebase is ready and userId is available
  useEffect(() => {
    if (db && userId && isAuthReady) {
      setAssignmentsLoading(true);
      const appId = APP_ID;
      const assignmentsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/assignments`);
      
      const unsubscribe = onSnapshot(assignmentsCollectionRef, (snapshot) => {
        const assignmentsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setAssignments(assignmentsData);
        setAssignmentsLoading(false);
      }, (error) => {
        console.error("Error fetching assignments:", error);
        setAssignmentsLoading(false);
      });

      return () => unsubscribe();
    }
  }, [db, userId, isAuthReady]);

  // Effect to fetch news releases from Firestore once Firebase is ready and userId is available
  useEffect(() => {
    if (db && userId && isAuthReady) {
      setNewsReleasesLoading(true);
      const appId = APP_ID;
      const newsReleasesCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/newsReleases`);
      
      const unsubscribe = onSnapshot(newsReleasesCollectionRef, (snapshot) => {
        const newsReleasesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setNewsReleases(newsReleasesData);
        setNewsReleasesLoading(false);
      }, (error) => {
        console.error("Error fetching news releases:", error);
        setNewsReleasesLoading(false);
      });

      return () => unsubscribe();
    }
  }, [db, userId, isAuthReady]);

  // Effect to fetch hot news checkpoints from Firestore once Firebase is ready and userId is available
  useEffect(() => {
    if (db && userId && isAuthReady) {
      setHotNewsCheckpointsLoading(true);
      const appId = APP_ID;
      const hotNewsCheckpointsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/hotNewsCheckpoints`);
      
      const unsubscribe = onSnapshot(hotNewsCheckpointsCollectionRef, (snapshot) => {
        const checkpointsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setHotNewsCheckpoints(checkpointsData);
        setHotNewsCheckpointsLoading(false);
      }, (error) => {
        console.error("Error fetching hot news checkpoints:", error);
        setHotNewsCheckpointsLoading(false);
      });

      return () => unsubscribe();
    }
  }, [db, userId, isAuthReady]);


  // Toggle dark mode
  const toggleDarkMode = () => {
    setIsDarkMode(prevMode => !prevMode);
  };

  // Dynamically apply dark mode class to the root HTML element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Handle input changes for the contact form
  const handleContactFormChange = (e) => {
    const { name, type, checked, value } = e.target;
    setContactFormFields(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // Handle file input changes (for contacts)
  const handleFileChange = (e, fileType) => {
    const file = e.target.files[0];
    if (file) {
      if (fileType === 'image') {
        setSelectedImageFile(file);
        setContactFormFields(prev => ({ ...prev, imageFileName: file.name }));
      } else if (fileType === 'audio') {
        setSelectedAudioFile(file);
        setContactFormFields(prev => ({ ...prev, audioFileName: file.name }));
      } else if (fileType === 'video') {
        setSelectedVideoFile(file);
        setContactFormFields(prev => ({ ...prev, videoFileName: file.name }));
      }
    } else {
      // Clear file and filename if input is cleared
      if (fileType === 'image') {
        setSelectedImageFile(null);
        setContactFormFields(prev => ({ ...prev, imageFileName: '' }));
      } else if (fileType === 'audio') {
        setSelectedAudioFile(null);
        setContactFormFields(prev => ({ ...prev, audioFileName: '' }));
      } else if (fileType === 'video') {
        setSelectedVideoFile(null);
        setContactFormFields(prev => ({ ...prev, videoFileName: '' }));
      }
    }
  };


  // Open the contact modal for adding or editing
  const openContactModal = (contact = null) => {
    setCurrentContact(contact);
    if (contact) {
      setContactFormFields({
        publicationName: contact.publicationName || '',
        editor: contact.editor || '',
        contactInfo: contact.contactInfo || '',
        deadlines: contact.deadlines || '',
        acceptsFreelancers: contact.acceptsFreelancers || false,
        imageFileName: contact.imageFileName || '',
        audioFileName: contact.audioFileName || '',
        videoFileName: contact.videoFileName || '',
      });
      // Set selected file for preview if a file name exists (cannot restore actual file, only name)
      // This part cannot load the *actual* file from disk, only re-display the name.
      // For actual previews on edit, you'd need the file URL from cloud storage.
      setSelectedImageFile(null);
      setSelectedAudioFile(null);
      setSelectedVideoFile(null);
    } else {
      // Reset form fields for new contact
      setContactFormFields({
        publicationName: '',
        editor: '',
        contactInfo: '',
        deadlines: '',
        acceptsFreelancers: false,
        imageFileName: '',
        audioFileName: '',
        videoFileName: '',
      });
      setSelectedImageFile(null);
      setSelectedAudioFile(null);
      setSelectedVideoFile(null);
    }
    setIsContactModalOpen(true);
  };

  // Close the contact modal
  const closeContactModal = () => {
    setIsContactModalOpen(false);
    setCurrentContact(null);
    setContactFormFields({
      publicationName: '',
      editor: '',
      contactInfo: '',
      deadlines: '',
      acceptsFreelancers: false,
      imageFileName: '',
      audioFileName: '',
      videoFileName: '',
    });
    setSelectedImageFile(null);
    setSelectedAudioFile(null);
    setSelectedVideoFile(null);
  };

  // Handle saving a contact (add or update)
  const handleSaveContact = async () => {
    if (!db || !userId) {
      console.error("Firestore DB or User ID not available.");
      return;
    }
    const appId = APP_ID;
    const contactsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/hotContacts`);

    try {
      if (currentContact) {
        // Update existing contact
        const contactDocRef = doc(db, `artifacts/${appId}/users/${userId}/hotContacts`, currentContact.id);
        await updateDoc(contactDocRef, contactFormFields);
        console.log("Contact updated successfully!");
      } else {
        // Add new contact
        await addDoc(contactsCollectionRef, contactFormFields);
        console.log("Contact added successfully!");
      }
      closeContactModal();
    } catch (error) {
      console.error("Error saving contact:", error);
      // Implement a user-friendly error message here if needed
    }
  };

  // Prepare for deletion (open confirmation modal)
  const handleDeleteContactConfirm = (contact) => {
    setContactToDelete(contact);
    setIsDeletingContact(true);
  };

  // Execute deletion
  const handleDeleteContact = async () => {
    if (!db || !userId || !contactToDelete) {
      console.error("Firestore DB, User ID, or contact to delete not available.");
      return;
    }
    const appId = APP_ID;

    try {
      const contactDocRef = doc(db, `artifacts/${appId}/users/${userId}/hotContacts`, contactToDelete.id);
      await deleteDoc(contactDocRef);
      console.log("Contact deleted successfully!");
      setIsDeletingContact(false); // Close confirmation modal
      setContactToDelete(null); // Clear contact to delete
    } catch (error) {
      console.error("Error deleting contact:", error);
      // Implement a user-friendly error message here
      setIsDeletingContact(false); // Close confirmation modal on error
      setContactToDelete(null); // Clear contact to delete on error
    }
  };

  // Cancel deletion
  const handleCancelContactDelete = () => {
    setIsDeletingContact(false);
    setContactToDelete(null);
  };

  // Calendar/Event Helper Functions
  const getDaysInMonth = (year, month) => {
    const date = new Date(year, month, 1);
    const days = [];
    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return days;
  };

  const getMonthName = (monthIndex) => {
    const months = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"];
    return months[monthIndex];
  };

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  // Event form handlers
  const handleEventFormChange = (e) => {
    const { name, value } = e.target;
    setEventFormFields(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const openEventModal = (event = null, dateString = '') => {
    setCurrentEvent(event);
    if (event) {
      setEventFormFields({
        title: event.title || '',
        date: event.date || '',
        time: event.time || '',
        location: event.location || '',
        pressApprovalContact: event.pressApprovalContact || '',
        description: event.description || '',
      });
    } else {
      setEventFormFields({
        title: '',
        date: dateString || '', // Pre-fill date if clicked on a day
        time: '',
        location: '',
        pressApprovalContact: '',
        description: '',
      });
    }
    setIsEventModalOpen(true);
  };

  const closeEventModal = () => {
    setIsEventModalOpen(false);
    setCurrentEvent(null);
    setEventFormFields({
      title: '',
      date: '',
      time: '',
      location: '',
      pressApprovalContact: '',
      description: '',
    });
  };

  const handleSaveEvent = async () => {
    if (!db || !userId) {
      console.error("Firestore DB or User ID not available.");
      return;
    }
    const appId = APP_ID;
    const eventsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/events`);

    try {
      if (currentEvent) {
        const eventDocRef = doc(db, `artifacts/${appId}/users/${userId}/events`, currentEvent.id);
        await updateDoc(eventDocRef, eventFormFields);
        console.log("Event updated successfully!");
      } else {
        await addDoc(eventsCollectionRef, eventFormFields);
        console.log("Event added successfully!");
      }
      closeEventModal();
    } catch (error) {
      console.error("Error saving event:", error);
    }
  };

  const handleDeleteEventConfirm = (event) => {
    setEventToDelete(event);
    setIsDeletingEvent(true);
  };

  const handleDeleteEvent = async () => {
    if (!db || !userId || !eventToDelete) {
      console.error("Firestore DB, User ID, or event to delete not available.");
      return;
    }
    const appId = APP_ID;

    try {
      const eventDocRef = doc(db, `artifacts/${appId}/users/${userId}/events`, eventToDelete.id);
      await deleteDoc(eventDocRef);
      console.log("Event deleted successfully!");
      setIsDeletingEvent(false);
      setEventToDelete(null);
    } catch (error) {
      console.error("Error deleting event:", error);
      setIsDeletingEvent(false);
      setEventToDelete(null);
    }
  };

  const handleCancelEventDelete = () => {
    setIsDeletingEvent(false);
    setEventToDelete(null);
  };

  // OCR Functions
  const handleOcrImageChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      setOcrImageFile(file);
      setOcrExtractedText(''); // Clear previous results
      setOcrError(''); // Clear previous errors
    } else {
      setOcrImageFile(null);
      setOcrExtractedText('');
      setOcrError('Please upload a valid image file (PNG, JPG, JPEG, GIF, WEBP).');
    }
  };

  const processOcr = async () => {
    if (!ocrImageFile) {
      setOcrError('Please select an image file first.');
      return;
    }

    setIsOcrProcessing(true);
    setOcrExtractedText('');
    setOcrError('');

    try {
      // Read file as Base64
      const reader = new FileReader();
      reader.readAsDataURL(ocrImageFile);
      reader.onloadend = async () => {
        const base64ImageData = reader.result.split(',')[1]; // Get base64 part

        let chatHistory = [];
        chatHistory.push({ role: "user", parts: [{ text: "Extract all text from this image." }] });
        const payload = {
            contents: [
                  {
                      role: "user",
                      parts: [
                          { text: "Extract all text from this image." },
                          {
                              inlineData: {
                                  mimeType: ocrImageFile.type,
                                  data: base64ImageData
                              }
                          }
                      ]
                  }
              ],
        };

        const apiKey = getGeminiKey();
        if (!apiKey) { setOcrError(NO_KEY_NOTE); setIsOcrProcessing(false); return; }
        const apiUrl = geminiUrl(apiKey);

        let response;
        let result;
        let retries = 0;
        const maxRetries = 5;
        const baseDelay = 1000; // 1 second

        while (retries < maxRetries) {
          try {
            response = await fetch(apiUrl, {
                       method: 'POST',
                       headers: { 'Content-Type': 'application/json' },
                       body: JSON.stringify(payload)
                   });
            result = await response.json();

            if (response.status === 429) { // Too Many Requests
              const delay = baseDelay * Math.pow(2, retries) + Math.random() * 1000; // Exponential backoff with jitter
              retries++;
              await new Promise(res => setTimeout(res, delay));
              continue; // Retry
            } else if (!response.ok) {
              throw new Error(`API error: ${response.statusText}`);
            }
            break; // Success, exit loop
          } catch (error) {
            console.error("Fetch error or non-retryable API error during OCR:", error);
            setOcrError(`Failed to process OCR: ${error.message}. Please try again.`);
            setIsOcrProcessing(false);
            return;
          }
        }

        if (!response || !response.ok) {
          setOcrError("Failed to process OCR after multiple retries. Please try again later.");
          setIsOcrProcessing(false);
          return;
        }

        if (result.candidates && result.candidates.length > 0 &&
            result.candidates[0].content && result.candidates[0].content.parts &&
            result.candidates[0].content.parts.length > 0) {
          const text = result.candidates[0].content.parts[0].text;
          setOcrExtractedText(text);
        } else {
          setOcrError('No text could be extracted from the image. Please try a clearer image.');
        }

        setIsOcrProcessing(false);
      };

      reader.onerror = () => {
        setOcrError('Failed to read image file.');
        setIsOcrProcessing(false);
      };

    } catch (error) {
      console.error("Error during OCR process:", error);
      setOcrError(`An unexpected error occurred: ${error.message}.`);
      setIsOcrProcessing(false);
    }
  };

  // Press Assignment Planning Guide Handlers
  const handleAssignmentFormChange = (e) => {
    const { name, value } = e.target;
    setAssignmentFormFields(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const openAssignmentModal = (assignment = null) => {
    setCurrentAssignment(assignment);
    if (assignment) {
      setAssignmentFormFields({
        title: assignment.title || '',
        assignedTo: assignment.assignedTo || '',
        dueDate: assignment.dueDate || '',
        status: assignment.status || 'Pending',
        priority: assignment.priority || 'Medium',
        description: assignment.description || '',
      });
    } else {
      setAssignmentFormFields({
        title: '',
        assignedTo: '',
        dueDate: '',
        status: 'Pending',
        priority: 'Medium',
        description: '',
      });
    }
    setIsAssignmentModalOpen(true);
  };

  const closeAssignmentModal = () => {
    setIsAssignmentModalOpen(false);
    setCurrentAssignment(null);
    setAssignmentFormFields({
      title: '',
      assignedTo: '',
      dueDate: '',
      status: 'Pending',
      priority: 'Medium',
      description: '',
    });
  };

  const handleSaveAssignment = async () => {
    if (!db || !userId) {
      console.error("Firestore DB or User ID not available.");
      return;
    }
    const appId = APP_ID;
    const assignmentsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/assignments`);

    try {
      if (currentAssignment) {
        const assignmentDocRef = doc(db, `artifacts/${appId}/users/${userId}/assignments`, currentAssignment.id);
        await updateDoc(assignmentDocRef, assignmentFormFields);
        console.log("Assignment updated successfully!");
      } else {
        await addDoc(assignmentsCollectionRef, assignmentFormFields);
        console.log("Assignment added successfully!");
      }
      closeAssignmentModal();
    } catch (error) {
      console.error("Error saving assignment:", error);
    }
  };

  const handleDeleteAssignmentConfirm = (assignment) => {
    setAssignmentToDelete(assignment);
    setIsDeletingAssignment(true);
  };

  const handleDeleteAssignment = async () => {
    if (!db || !userId || !assignmentToDelete) {
      console.error("Firestore DB, User ID, or assignment to delete not available.");
      return;
    }
    const appId = APP_ID;

    try {
      const assignmentDocRef = doc(db, `artifacts/${appId}/users/${userId}/assignments`, assignmentToDelete.id);
      await deleteDoc(assignmentDocRef);
      console.log("Assignment deleted successfully!");
      setIsDeletingAssignment(false);
      setAssignmentToDelete(null);
    } catch (error) {
      console.error("Error deleting assignment:", error);
      setIsDeletingAssignment(false);
      setAssignmentToDelete(null);
    }
  };

  const handleCancelAssignmentDelete = () => {
    setIsDeletingAssignment(false);
    setAssignmentToDelete(null);
  };

  // Voice-to-Text Functions
  useEffect(() => {
    // Check for browser compatibility
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false; // Capture single phrases
      recognitionRef.current.interimResults = true; // Get interim results
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        setTranscribedText(finalTranscript + interimTranscript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        setTranscribedText(`Error: ${event.error}. Please ensure microphone is connected and permissions are granted.`);
      };

      recognitionRef.current.onend = () => {
        setIsRecording(false);
        console.log('Speech recognition ended.');
      };
    } else {
      console.warn('Speech Recognition API not supported in this browser.');
      // Update UI to reflect no support
      setTranscribedText('Speech Recognition not supported in your browser.');
    }

    // Clean up recognition object on component unmount
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startRecognition = () => {
    if (recognitionRef.current) {
      setTranscribedText(''); // Clear previous text
      setIsRecording(true);
      try { recognitionRef.current.start(); } catch (e) { console.warn('Speech recognition already running', e); }
    } else {
      setTranscribedText('Speech Recognition is not available.');
    }
  };

  const stopRecognition = () => {
    if (recognitionRef.current) {
      setIsRecording(false);
      try { recognitionRef.current.stop(); } catch (e) { /* not running */ }
    }
  };

  // Text-to-Speech Functions
  useEffect(() => {
    // Function to populate voice list
    if (!synth) return undefined;
    const populateVoiceList = () => {
      const voices = synth.getVoices();
      setTtsVoices(voices);
      if (voices.length > 0) {
        // Set a default voice if none is selected
        setSelectedTtsVoice((prev) => prev || voices[0].name);
      }
    };

    // Populate voices when they are loaded
    synth.onvoiceschanged = populateVoiceList;

    // Call populateVoiceList immediately if voices are already loaded
    if (synth.getVoices().length > 0) {
      populateVoiceList();
    }

    return () => {
      synth.onvoiceschanged = null; // Clean up event listener
      synth.cancel(); // Stop any ongoing speech
    };
  }, [synth]); // run once; changing the voice no longer cancels speech

  const speakText = () => {
    if (!synth) return;
    if (synth.speaking) {
      synth.cancel(); // Stop current speech if any
    }
    if (ttsInput) {
      const utterance = new SpeechSynthesisUtterance(ttsInput);
      const voice = ttsVoices.find(v => v.name === selectedTtsVoice);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (event) => {
        console.error('SpeechSynthesisUtterance.onerror', event);
        setIsSpeaking(false);
      };

      synth.speak(utterance);
    }
  };

  const cancelSpeech = () => {
    if (synth) synth.cancel();
    setIsSpeaking(false);
  };

  // News Release Functions
  const handleNewsReleaseFormChange = (e) => {
    const { name, value } = e.target;
    setNewsReleaseFormFields(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  // New function to generate news release body using AI
  const generateNewsReleaseBodyWithAI = async () => {
    const { headline, dateline } = newsReleaseFormFields;
    if (!headline || !dateline) {
      // You could add a user-friendly message here, e.g., using a toast notification
      alert('Please enter a Headline and Dateline to generate news release body.');
      return;
    }

    setIsGeneratingNewsReleaseBody(true);
    let generatedBody = '';

    try {
      const prompt = `Draft a concise news release body (around 3-5 paragraphs) based on the following information. Ensure it's professional, factual, and suitable for immediate publication.
      Headline: "${headline}"
      Dateline: "${dateline}"

      Provide only the body text, no salutations or sign-offs.`;

      let chatHistory = [];
      chatHistory.push({ role: "user", parts: [{ text: prompt }] });
      const payload = { contents: chatHistory };

      const apiKey = getGeminiKey();
      if (!apiKey) { setAiNote(NO_KEY_NOTE); return; }
      setAiNote('');
      const apiUrl = geminiUrl(apiKey);

      let response;
      let result;
      let retries = 0;
      const maxRetries = 5;
      const baseDelay = 1000; // 1 second

      while (retries < maxRetries) {
        try {
          response = await fetch(apiUrl, {
                     method: 'POST',
                     headers: { 'Content-Type': 'application/json' },
                     body: JSON.stringify(payload)
                 });
          result = await response.json();

          if (response.status === 429) { // Too Many Requests
            const delay = baseDelay * Math.pow(2, retries) + Math.random() * 1000; // Exponential backoff with jitter
            retries++;
            await new Promise(res => setTimeout(res, delay));
            continue; // Retry
          } else if (!response.ok) {
            throw new Error(`API error: ${response.statusText}`);
          }
          break; // Success, exit loop
        } catch (error) {
          console.error("Fetch error or non-retryable API error during news release generation:", error);
          alert(`Failed to generate news release body: ${error.message}. Please try again.`);
          setIsGeneratingNewsReleaseBody(false);
          return;
        }
      }

      if (!response || !response.ok) {
        alert("Failed to generate news release body after multiple retries. Please try again later.");
        setIsGeneratingNewsReleaseBody(false);
        return;
      }


      if (result.candidates && result.candidates.length > 0 &&
          result.candidates[0].content && result.candidates[0].content.parts &&
          result.candidates[0].content.parts.length > 0) {
        generatedBody = result.candidates[0].content.parts[0].text;
        setNewsReleaseFormFields(prev => ({
          ...prev,
          body: generatedBody,
        }));
      } else {
        alert('Could not generate news release body. Please try again with more descriptive input.');
      }
    } catch (error) {
      console.error("Error generating news release body:", error);
      alert(`An unexpected error occurred: ${error.message}.`);
    } finally {
      setIsGeneratingNewsReleaseBody(false);
    }
  };

  const openNewsReleaseModal = (release = null) => {
    setCurrentNewsRelease(release);
    if (release) {
      setNewsReleaseFormFields({
        headline: release.headline || '',
        dateline: release.dateline || '',
        contactName: release.contactName || '',
        contactEmail: release.contactEmail || '',
        contactPhone: release.contactPhone || '',
        releaseDate: release.releaseDate || '',
        body: release.body || '',
      });
    } else {
      setNewsReleaseFormFields({
        headline: '',
        dateline: '',
        contactName: '',
        contactEmail: '',
        contactPhone: '',
        releaseDate: '',
        body: '',
      });
    }
    setIsNewsReleaseModalOpen(true);
  };

  const closeNewsReleaseModal = () => {
    setIsNewsReleaseModalOpen(false);
    setCurrentNewsRelease(null);
    setNewsReleaseFormFields({
      headline: '',
      dateline: '',
      contactName: '',
      contactEmail: '',
      contactPhone: '',
      releaseDate: '',
      body: '',
    });
  };

  const handleSaveNewsRelease = async () => {
    if (!db || !userId) {
      console.error("Firestore DB or User ID not available.");
      return;
    }
    const appId = APP_ID;
    const newsReleasesCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/newsReleases`);

    try {
      if (currentNewsRelease) {
        const releaseDocRef = doc(db, `artifacts/${appId}/users/${userId}/newsReleases`, currentNewsRelease.id);
        await updateDoc(releaseDocRef, newsReleaseFormFields);
        console.log("News Release updated successfully!");
      } else {
        await addDoc(newsReleasesCollectionRef, newsReleaseFormFields);
        console.log("News Release added successfully!");
      }
      closeNewsReleaseModal();
    } catch (error) {
      console.error("Error saving news release:", error);
    }
  };

  const handleDeleteNewsReleaseConfirm = (release) => {
    setNewsReleaseToDelete(release);
    setIsDeletingNewsRelease(true);
  };

  const handleDeleteNewsRelease = async () => {
    if (!db || !userId || !newsReleaseToDelete) {
      console.error("Firestore DB, User ID, or news release to delete not available.");
      return;
    }
    const appId = APP_ID;

    try {
      const releaseDocRef = doc(db, `artifacts/${appId}/users/${userId}/newsReleases`, newsReleaseToDelete.id);
      await deleteDoc(releaseDocRef);
      console.log("News Release deleted successfully!");
      setIsDeletingNewsRelease(false);
      setNewsReleaseToDelete(null);
    } catch (error) {
      console.error("Error deleting news release:", error);
      setIsDeletingNewsRelease(false);
      setNewsReleaseToDelete(null);
    }
  };

  const handleCancelNewsReleaseDelete = () => {
    setIsDeletingNewsRelease(false);
    setNewsReleaseToDelete(null);
  };

  // Hot News Checkpoints Functions
  const handleHotNewsCheckpointFormChange = (e) => {
    const { name, value } = e.target;
    setHotNewsCheckpointFormFields(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const openHotNewsCheckpointModal = (checkpoint = null) => {
    setCurrentHotNewsCheckpoint(checkpoint);
    if (checkpoint) {
      setHotNewsCheckpointFormFields({
        topic: checkpoint.topic || '',
        keyFacts: checkpoint.keyFacts || '',
        sourcesConsulted: checkpoint.sourcesConsulted || '',
        urgencyLevel: checkpoint.urgencyLevel || 'Medium',
        nextSteps: checkpoint.nextSteps || '',
        dateTimeCaptured: checkpoint.dateTimeCaptured || '',
      });
    } else {
      setHotNewsCheckpointFormFields({
        topic: '',
        keyFacts: '',
        sourcesConsulted: '',
        urgencyLevel: 'Medium',
        nextSteps: '',
        dateTimeCaptured: localDateTimeString(new Date()), // Pre-fill with current local date and time
      });
    }
    setIsHotNewsCheckpointModalOpen(true);
  };

  const closeHotNewsCheckpointModal = () => {
    setIsHotNewsCheckpointModalOpen(false);
    setCurrentHotNewsCheckpoint(null);
    setHotNewsCheckpointFormFields({
      topic: '',
      keyFacts: '',
      sourcesConsulted: '',
      urgencyLevel: 'Medium',
      nextSteps: '',
      dateTimeCaptured: '',
    });
  };

  const handleSaveHotNewsCheckpoint = async () => {
    if (!db || !userId) {
      console.error("Firestore DB or User ID not available.");
      return;
    }
    const appId = APP_ID;
    const hotNewsCheckpointsCollectionRef = collection(db, `artifacts/${appId}/users/${userId}/hotNewsCheckpoints`);

    try {
      if (currentHotNewsCheckpoint) {
        const checkpointDocRef = doc(db, `artifacts/${appId}/users/${userId}/hotNewsCheckpoints`, currentHotNewsCheckpoint.id);
        await updateDoc(checkpointDocRef, hotNewsCheckpointFormFields);
        console.log("Hot News Checkpoint updated successfully!");
      } else {
        await addDoc(hotNewsCheckpointsCollectionRef, hotNewsCheckpointFormFields);
        console.log("Hot News Checkpoint added successfully!");
      }
      closeHotNewsCheckpointModal();
    } catch (error) {
      console.error("Error saving hot news checkpoint:", error);
    }
  };

  const handleDeleteHotNewsCheckpointConfirm = (checkpoint) => {
    setHotNewsCheckpointToDelete(checkpoint);
    setIsDeletingHotNewsCheckpoint(true);
  };

  const handleDeleteHotNewsCheckpoint = async () => {
    if (!db || !userId || !hotNewsCheckpointToDelete) {
      console.error("Firestore DB, User ID, or hot news checkpoint to delete not available.");
      return;
    }
    const appId = APP_ID;

    try {
      const checkpointDocRef = doc(db, `artifacts/${appId}/users/${userId}/hotNewsCheckpoints`, hotNewsCheckpointToDelete.id);
      await deleteDoc(checkpointDocRef);
      console.log("Hot News Checkpoint deleted successfully!");
      setIsDeletingHotNewsCheckpoint(false);
      setHotNewsCheckpointToDelete(null);
    } catch (error) {
      console.error("Error deleting hot news checkpoint:", error);
      setIsDeletingHotNewsCheckpoint(false);
      setHotNewsCheckpointToDelete(null);
    }
  };

  const handleCancelHotNewsCheckpointDelete = () => {
    setIsDeletingHotNewsCheckpoint(false);
    setHotNewsCheckpointToDelete(null);
  };


  // Helper function to render content based on active section
  // Sections shared between the Forms page and their own nav pages (the original left these pages empty)
  const renderAssignmentsBlock = () => (
    <>
            {/* Press Assignment Planning Guide Form - Now separate from general Assignments section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Press Assignment Planning Guide (Form)</h3>
                <button
                  onClick={() => openAssignmentModal()}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                >
                  <PlusCircle className="mr-2" size={20} /> Add New Assignment
                </button>
              </div>

              {assignmentsLoading ? (
                <div className="flex items-center justify-center h-32">
                  <p className="text-gray-600 dark:text-gray-300">Loading assignments...</p>
                </div>
              ) : assignments.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400 text-center py-8">No assignments added yet. Click "Add New Assignment" to get started!</p>
              ) : (
                <div className="space-y-4">
                  {assignments.map(assignment => (
                    <div key={assignment.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center">
                      <div className="flex-1 mb-2 sm:mb-0">
                        <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{assignment.title}</p>
                        <p className="text-gray-700 dark:text-gray-300">Assigned To: {assignment.assignedTo}</p>
                        <p className="text-gray-600 dark:text-gray-400">Due: {assignment.dueDate}</p>
                        <p className="text-gray-600 dark:text-gray-400">Status: <span className={`font-semibold ${assignment.status === 'Completed' ? 'text-green-600' : assignment.status === 'Canceled' ? 'text-red-600' : 'text-blue-600'}`}>{assignment.status}</span></p>
                        <p className="text-gray-600 dark:text-gray-400">Priority: {assignment.priority}</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openAssignmentModal(assignment)}
                          className="p-2 rounded-full bg-yellow-500 text-white hover:bg-yellow-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                          aria-label={`Edit ${assignment.title}`}
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteAssignmentConfirm(assignment)}
                          className="p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                          aria-label={`Delete ${assignment.title}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
    </>
  );
  const renderMediaTools = () => (
    <>
            {/* OCR Text Extraction Section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">OCR Text Extraction</h3>
              </div>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                Upload an image of a form or document to extract text using Optical Character Recognition (OCR).
              </p>
              <div className="mb-4">
                <label htmlFor="ocrImageUpload" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Upload Image for OCR</label>
                <input
                  type="file"
                  id="ocrImageUpload"
                  accept="image/*"
                  onChange={handleOcrImageChange}
                  className="w-full text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-indigo-800 dark:file:text-indigo-100 dark:hover:file:bg-indigo-700"
                />
                {ocrImageFile && (
                  <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                    <FileImage size={16} className="mr-1 text-indigo-400" />
                    Selected: {ocrImageFile.name}
                  </div>
                )}
                 {ocrImageFile && (
                          <div className="mt-4 border border-gray-300 dark:border-gray-700 rounded-lg p-2 flex justify-center items-center overflow-hidden">
                            <img src={URL.createObjectURL(ocrImageFile)} alt="OCR Image Preview" className="max-w-full h-auto max-h-48 rounded" />
                          </div>
                        )}
              </div>
              <button
                onClick={processOcr}
                disabled={!ocrImageFile || isOcrProcessing}
                className="flex items-center px-6 py-3 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isOcrProcessing ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  <>
                    <ScanText className="mr-2" size={20} /> Extract Text with OCR
                  </>
                )}
              </button>

              {ocrError && (
                <div className="mt-4 text-red-600 dark:text-red-400 text-sm p-3 bg-red-100 dark:bg-red-900 rounded-lg">
                  {ocrError === NO_KEY_NOTE ? ocrError : `Error: ${ocrError}`}
                </div>
              )}

              {ocrExtractedText && (
                <div className="mt-6">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Extracted Text:</h4>
                  <textarea
                    readOnly
                    value={ocrExtractedText}
                    rows="10"
                    className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-y font-mono text-sm"
                  ></textarea>
                </div>
              )}
            </div>

            {/* Voice-to-Text Transcription Section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Voice-to-Text Transcription</h3>
              </div>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                Use your microphone to convert spoken words into written text.
              </p>
              <div className="mb-4">
                <button
                  onClick={isRecording ? stopRecognition : startRecognition}
                  className={`flex items-center px-6 py-3 rounded-lg shadow transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-opacity-50
                    ${isRecording
                      ? 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
                      : 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500'
                    }`}
                  disabled={!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)}
                >
                  <Mic className="mr-2" size={20} />
                  {isRecording ? 'Stop Listening' : 'Start Listening'}
                </button>
              </div>
              <textarea
                readOnly
                value={transcribedText}
                rows="5"
                className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-y font-mono text-sm"
                placeholder="Spoken text will appear here..."
              ></textarea>
            </div>

            {/* Text-to-Speech Output Section */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Text-to-Speech Output</h3>
              </div>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                Type text below to have it read aloud.
              </p>
              <div className="mb-4">
                <textarea
                  value={ttsInput}
                  onChange={(e) => setTtsInput(e.target.value)}
                  rows="3"
                  className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-y font-mono text-sm"
                  placeholder="Enter text to speak..."
                ></textarea>
              </div>
              <div className="flex items-center space-x-4 mb-4">
                {ttsVoices.length > 0 && (
                  <select
                    value={selectedTtsVoice}
                    onChange={(e) => setSelectedTtsVoice(e.target.value)}
                    className="p-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {ttsVoices.map(voice => (
                      <option key={voice.name} value={voice.name}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </select>
                )}
                <button
                  onClick={speakText}
                  disabled={!ttsInput || isSpeaking}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Volume2 className="mr-2" size={20} /> Play Text
                </button>
                <button
                  onClick={cancelSpeech}
                  disabled={!isSpeaking}
                  className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <VolumeX className="mr-2" size={20} /> Stop Playing
                </button>
              </div>
              {!('SpeechSynthesisUtterance' in window) && (
                <p className="text-red-600 dark:text-red-400 text-sm">Text-to-Speech is not fully supported in your browser.</p>
              )}
            </div>


            {/* Other input sections (from previous version) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Text Input</h3>
                <Type className="text-blue-500 mb-3" size={32} />
                <p className="text-gray-600 dark:text-gray-400">Fill out forms, take notes, and submit written reports.</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Audio Input</h3>
                <Mic className="text-green-500 mb-3" size={32} />
                <p className="text-gray-600 dark:text-gray-400">Record voice memos, interviews, or dictate form entries.</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Photo Input</h3>
                <Camera className="text-purple-500 mb-3" size={32} />
                <p className="text-gray-600 dark:text-gray-400">Upload, annotate, and attach images directly to forms.</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Video Input</h3>
                <Video className="text-red-500 mb-3" size={32} />
                <p className="text-gray-600 dark:text-gray-400">Capture or upload video clips relevant to assignments.</p>
              </div>
            </div>
    </>
  );
  // Modals used from several pages (the original only rendered these inside the Calendar page, so buttons on Forms did nothing)
  const renderSharedModals = () => (
    <>
            {/* Assignment Modal */}
            {isAssignmentModalOpen && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg p-6 relative overflow-y-auto max-h-[90vh]">
                  <button
                    onClick={closeAssignmentModal}
                    className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    aria-label="Close assignment modal"
                  >
                    <XCircle size={24} />
                  </button>
                  <h3 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">
                    {currentAssignment ? 'Edit Assignment' : 'Add New Assignment'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="assignmentTitle" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assignment Title</label>
                      <input
                        type="text"
                        id="assignmentTitle"
                        name="title"
                        value={assignmentFormFields.title}
                        onChange={handleAssignmentFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., City Council Meeting Coverage"
                      />
                    </div>
                    <div>
                      <label htmlFor="assignedTo" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assigned To</label>
                      <input
                        type="text"
                        id="assignedTo"
                        name="assignedTo"
                        value={assignmentFormFields.assignedTo}
                        onChange={handleAssignmentFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., Jane Doe, Team Alpha"
                      />
                    </div>
                    <div>
                      <label htmlFor="assignmentDueDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Due Date</label>
                      <input
                        type="date"
                        id="assignmentDueDate"
                        name="dueDate"
                        value={assignmentFormFields.dueDate}
                        onChange={handleAssignmentFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="assignmentStatus" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                      <select
                        id="assignmentStatus"
                        name="status"
                        value={assignmentFormFields.status}
                        onChange={handleAssignmentFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Awaiting Review">Awaiting Review</option>
                        <option value="Canceled">Canceled</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="assignmentPriority" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority</label>
                      <select
                        id="assignmentPriority"
                        name="priority"
                        value={assignmentFormFields.priority}
                        onChange={handleAssignmentFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="assignmentDescription" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                      <textarea
                        id="assignmentDescription"
                        name="description"
                        value={assignmentFormFields.description}
                        onChange={handleAssignmentFormChange}
                        rows="4"
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Detailed description of the assignment, tasks, and objectives..."
                      ></textarea>
                    </div>
                  </div>
                  <div className="mt-8 flex justify-end space-x-3">
                    <button
                      onClick={closeAssignmentModal}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveAssignment}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                    >
                      {currentAssignment ? 'Update Assignment' : 'Save Assignment'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Assignment Confirmation Modal */}
            {isDeletingAssignment && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-sm p-6 relative text-center">
                  <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Confirm Deletion</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-6">
                    Are you sure you want to delete the assignment: **{assignmentToDelete?.title}**? This action cannot be undone.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={handleCancelAssignmentDelete}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteAssignment}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* News Release Modal */}
            {isNewsReleaseModalOpen && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg p-6 relative overflow-y-auto max-h-[90vh]">
                  <button
                    onClick={closeNewsReleaseModal}
                    className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    aria-label="Close news release modal"
                  >
                    <XCircle size={24} />
                  </button>
                  <h3 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">
                    {currentNewsRelease ? 'Edit News Release' : 'Create New News Release'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="newsHeadline" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Headline</label>
                      <input
                        type="text"
                        id="newsHeadline"
                        name="headline"
                        value={newsReleaseFormFields.headline}
                        onChange={handleNewsReleaseFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="e.g., Local Hero Saves Cat from Tree"
                      />
                    </div>
                    <div>
                      <label htmlFor="newsDateline" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dateline</label>
                      <input
                        type="text"
                        id="newsDateline"
                        name="dateline"
                        value={newsReleaseFormFields.dateline}
                        onChange={handleNewsReleaseFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="e.g., CITY, STATE – Month Day, Year"
                      />
                    </div>
                    <div>
                      <label htmlFor="newsContactName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Name</label>
                      <input
                        type="text"
                        id="newsContactName"
                        name="contactName"
                        value={newsReleaseFormFields.contactName}
                        onChange={handleNewsReleaseFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="e.g., John Smith"
                      />
                    </div>
                    <div>
                      <label htmlFor="newsContactEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Email</label>
                      <input
                        type="email"
                        id="newsContactEmail"
                        name="contactEmail"
                        value={newsReleaseFormFields.contactEmail}
                        onChange={handleNewsReleaseFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="e.g., john.smith@example.com"
                      />
                    </div>
                    <div>
                      <label htmlFor="newsContactPhone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Phone</label>
                      <input
                        type="tel"
                        id="newsContactPhone"
                        name="contactPhone"
                        value={newsReleaseFormFields.contactPhone}
                        onChange={handleNewsReleaseFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500"
                        placeholder="e.g., 555-123-4567"
                      />
                    </div>
                    <div>
                      <label htmlFor="newsReleaseDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Release Date</label>
                      <input
                        type="date"
                        id="newsReleaseDate"
                        name="releaseDate"
                        value={newsReleaseFormFields.releaseDate}
                        onChange={handleNewsReleaseFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="newsBody" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Body of Release</label>
                      <textarea
                        id="newsBody"
                        name="body"
                        value={newsReleaseFormFields.body}
                        onChange={handleNewsReleaseFormChange}
                        rows="10"
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-purple-500 focus:border-purple-500 resize-y"
                        placeholder="Start typing your news release here..."
                      ></textarea>
                      <button
                        onClick={generateNewsReleaseBodyWithAI}
                        disabled={isGeneratingNewsReleaseBody || !newsReleaseFormFields.headline || !newsReleaseFormFields.dateline}
                        className="mt-4 flex items-center px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg shadow-md hover:from-purple-600 hover:to-indigo-700 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isGeneratingNewsReleaseBody ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Drafting...
                          </>
                        ) : (
                          <>
                            <Sparkles className="mr-2" size={20} /> Draft Body with AI
                          </>
                        )}
                      </button>
                      {aiNote && (
                        <p className="mt-3 text-sm p-3 rounded-lg bg-blue-50 dark:bg-gray-700 text-blue-800 dark:text-blue-200">{aiNote}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-8 flex justify-end space-x-3">
                    <button
                      onClick={closeNewsReleaseModal}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveNewsRelease}
                      className="px-6 py-3 bg-purple-600 text-white rounded-lg shadow hover:bg-purple-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50"
                    >
                      {currentNewsRelease ? 'Update Release' : 'Save Release'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete News Release Confirmation Modal */}
            {isDeletingNewsRelease && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-sm p-6 relative text-center">
                  <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Confirm Deletion</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-6">
                    Are you sure you want to delete the news release: **{newsReleaseToDelete?.headline}**? This action cannot be undone.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={handleCancelNewsReleaseDelete}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteNewsRelease}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Hot News Checkpoint Modal */}
            {isHotNewsCheckpointModalOpen && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg p-6 relative overflow-y-auto max-h-[90vh]">
                  <button
                    onClick={closeHotNewsCheckpointModal}
                    className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    aria-label="Close hot news checkpoint modal"
                  >
                    <XCircle size={24} />
                  </button>
                  <h3 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">
                    {currentHotNewsCheckpoint ? 'Edit Hot News Checkpoint' : 'Add New Hot News Checkpoint'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="checkpointTopic" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Topic / Subject</label>
                      <input
                        type="text"
                        id="checkpointTopic"
                        name="topic"
                        value={hotNewsCheckpointFormFields.topic}
                        onChange={handleHotNewsCheckpointFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-pink-500 focus:border-pink-500"
                        placeholder="e.g., City Council Vote on Zoning"
                      />
                    </div>
                    <div>
                      <label htmlFor="checkpointKeyFacts" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Key Facts</label>
                      <textarea
                        id="checkpointKeyFacts"
                        name="keyFacts"
                        value={hotNewsCheckpointFormFields.keyFacts}
                        onChange={handleHotNewsCheckpointFormChange}
                        rows="5"
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-pink-500 focus:border-pink-500 resize-y"
                        placeholder="Bullet points of crucial information..."
                      ></textarea>
                    </div>
                    <div>
                      <label htmlFor="checkpointSources" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Sources Consulted</label>
                      <input
                        type="text"
                        id="checkpointSources"
                        name="sourcesConsulted"
                        value={hotNewsCheckpointFormFields.sourcesConsulted}
                        onChange={handleHotNewsCheckpointFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-pink-500 focus:border-pink-500"
                        placeholder="e.g., Councilwoman Jane Doe, Public Records"
                      />
                    </div>
                    <div>
                      <label htmlFor="checkpointUrgency" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Urgency Level</label>
                      <select
                        id="checkpointUrgency"
                        name="urgencyLevel"
                        value={hotNewsCheckpointFormFields.urgencyLevel}
                        onChange={handleHotNewsCheckpointFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-pink-500 focus:border-pink-500"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="checkpointNextSteps" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Next Steps</label>
                      <textarea
                        id="checkpointNextSteps"
                        name="nextSteps"
                        value={hotNewsCheckpointFormFields.nextSteps}
                        onChange={handleHotNewsCheckpointFormChange}
                        rows="3"
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-pink-500 focus:border-pink-500 resize-y"
                        placeholder="e.g., Interview mayor, check public reaction"
                      ></textarea>
                    </div>
                    <div>
                      <label htmlFor="checkpointDateTimeCaptured" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date/Time Captured</label>
                      <input
                        type="datetime-local"
                        id="checkpointDateTimeCaptured"
                        name="dateTimeCaptured"
                        value={hotNewsCheckpointFormFields.dateTimeCaptured}
                        onChange={handleHotNewsCheckpointFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-pink-500 focus:border-pink-500"
                      />
                    </div>
                  </div>
                  <div className="mt-8 flex justify-end space-x-3">
                    <button
                      onClick={closeHotNewsCheckpointModal}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveHotNewsCheckpoint}
                      className="px-6 py-3 bg-pink-600 text-white rounded-lg shadow hover:bg-pink-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-opacity-50"
                    >
                      {currentHotNewsCheckpoint ? 'Update Checkpoint' : 'Save Checkpoint'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Hot News Checkpoint Confirmation Modal */}
            {isDeletingHotNewsCheckpoint && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-sm p-6 relative text-center">
                  <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Confirm Deletion</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-6">
                    Are you sure you want to delete the checkpoint for **{hotNewsCheckpointToDelete?.topic}**? This action cannot be undone.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={handleCancelHotNewsCheckpointDelete}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteHotNewsCheckpoint}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
    </>
  );

  const renderContent = () => {
    if (activeSection === 'palor-tricks') return <PalorTricks />;
    // Check if Firebase is loading or authentication is not ready
    if (loadingFirebase) {
      return (
        <div className="flex items-center justify-center h-full min-h-[500px]">
          <p className="text-gray-600 dark:text-gray-300">Loading application data...</p>
        </div>
      );
    }

    // Display user ID for multi-user app requirement
    const displayUserId = userId ? (
      <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-md text-sm text-gray-700 dark:text-gray-300 mb-4 break-words">
        Saved on this device only. Nothing is uploaded, and clearing this browser's site data clears the newsroom.
      </div>
    ) : null;


    switch (activeSection) {
      case 'palor-tricks':
        return <PalorTricks />;
      case 'forms':
        return (
          <div className="p-6">
            <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-gray-100">Digital Forms Library</h2>
            {displayUserId}
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-8">
              Here, journalists can access a comprehensive library of digital forms, including the "Hot Contacts: Local Publications", "Press Assignment Planning Guide", "Daily Action Planner", "Hot News Checkpoints", "Quick Step Property Release", "Reporter’s Instant News Release", and "Quick Step Publication Release". These forms support multimodal input (text, audio, photo, video) and digital signatures.
            </p>

            {/* Hot Contacts: Local Publications Form */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Hot Contacts: Local Publications</h3>
                <button
                  onClick={() => openContactModal()}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                >
                  <PlusCircle className="mr-2" size={20} /> Add New Contact
                </button>
              </div>

              {contactsLoading ? (
                <div className="flex items-center justify-center h-32">
                  <p className="text-gray-600 dark:text-gray-300">Loading contacts...</p>
                </div>
              ) : contacts.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400 text-center py-8">No contacts added yet. Click "Add New Contact" to get started!</p>
              ) : (
                <div className="space-y-4">
                  {contacts.map(contact => (
                    <div key={contact.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center">
                      <div className="flex-1 mb-2 sm:mb-0">
                        <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{contact.publicationName}</p>
                        <p className="text-gray-700 dark:text-gray-300">Editor: {contact.editor}</p>
                        <p className="text-gray-600 dark:text-gray-400">Contact: {contact.contactInfo}</p>
                        <p className="text-gray-600 dark:text-gray-400">Deadlines: {contact.deadlines}</p>
                        <p className="text-gray-600 dark:text-gray-400">
                          Accepts Freelancers: <span className={`${contact.acceptsFreelancers ? 'text-green-500' : 'text-red-500'}`}>
                            {contact.acceptsFreelancers ? 'Yes' : 'No'}
                          </span>
                        </p>
                        <div className="flex items-center space-x-2 mt-2 text-sm text-gray-600 dark:text-gray-400">
                          {contact.imageFileName && (
                            <span className="flex items-center">
                              <FileImage size={16} className="mr-1 text-blue-400" /> {contact.imageFileName}
                            </span>
                          )}
                          {contact.audioFileName && (
                            <span className="flex items-center">
                              <FileAudio size={16} className="mr-1 text-green-400" /> {contact.audioFileName}
                            </span>
                          )}
                          {contact.videoFileName && (
                            <span className="flex items-center">
                              <FileVideo size={16} className="mr-1 text-purple-400" /> {contact.videoFileName}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openContactModal(contact)}
                          className="p-2 rounded-full bg-yellow-500 text-white hover:bg-yellow-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                          aria-label={`Edit ${contact.publicationName}`}
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteContactConfirm(contact)}
                          className="p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                          aria-label={`Delete ${contact.publicationName}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {renderAssignmentsBlock()}

            {/* Reporter's Instant News Release Form */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Reporter's Instant News Release</h3>
                <button
                  onClick={() => openNewsReleaseModal()}
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg shadow hover:bg-purple-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50"
                >
                  <Newspaper className="mr-2" size={20} /> Create New Release
                </button>
              </div>

              {newsReleasesLoading ? (
                <div className="flex items-center justify-center h-32">
                  <p className="text-gray-600 dark:text-gray-300">Loading news releases...</p>
                </div>
              ) : newsReleases.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400 text-center py-8">No news releases added yet. Click "Create New Release" to get started!</p>
              ) : (
                <div className="space-y-4">
                  {newsReleases.map(release => (
                    <div key={release.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center">
                      <div className="flex-1 mb-2 sm:mb-0">
                        <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{release.headline}</p>
                        <p className="text-gray-700 dark:text-gray-300">Dateline: {release.dateline}</p>
                        <p className="text-gray-600 dark:text-gray-400">Release Date: {release.releaseDate}</p>
                        <p className="text-gray-600 dark:text-gray-400">Contact: {release.contactName} ({release.contactEmail})</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openNewsReleaseModal(release)}
                          className="p-2 rounded-full bg-yellow-500 text-white hover:bg-yellow-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                          aria-label={`Edit ${release.headline}`}
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteNewsReleaseConfirm(release)}
                          className="p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                          aria-label={`Delete ${release.headline}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hot News Checkpoints Form */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6 border-b pb-4 border-gray-200 dark:border-gray-700">
                <h3 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Hot News Checkpoints</h3>
                <button
                  onClick={() => openHotNewsCheckpointModal()}
                  className="flex items-center px-4 py-2 bg-pink-600 text-white rounded-lg shadow hover:bg-pink-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-opacity-50"
                >
                  <NotebookText className="mr-2" size={20} /> Add New Checkpoint
                </button>
              </div>

              {hotNewsCheckpointsLoading ? (
                <div className="flex items-center justify-center h-32">
                  <p className="text-gray-600 dark:text-gray-300">Loading hot news checkpoints...</p>
                </div>
              ) : hotNewsCheckpoints.length === 0 ? (
                <p className="text-gray-600 dark:text-gray-400 text-center py-8">No hot news checkpoints added yet. Click "Add New Checkpoint" to get started!</p>
              ) : (
                <div className="space-y-4">
                  {hotNewsCheckpoints.map(checkpoint => (
                    <div key={checkpoint.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center">
                      <div className="flex-1 mb-2 sm:mb-0">
                        <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{checkpoint.topic}</p>
                        <p className="text-gray-700 dark:text-gray-300">Urgency: <span className={`font-semibold ${checkpoint.urgencyLevel === 'High' ? 'text-red-500' : checkpoint.urgencyLevel === 'Medium' ? 'text-yellow-500' : 'text-green-500'}`}>{checkpoint.urgencyLevel}</span></p>
                        <p className="text-gray-600 dark:text-gray-400">Captured: {checkpoint.dateTimeCaptured}</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openHotNewsCheckpointModal(checkpoint)}
                          className="p-2 rounded-full bg-yellow-500 text-white hover:bg-yellow-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                          aria-label={`Edit ${checkpoint.topic}`}
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDeleteHotNewsCheckpointConfirm(checkpoint)}
                          className="p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                          aria-label={`Delete ${checkpoint.topic}`}
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>


            {renderMediaTools()}

            {/* Contact Modal */}
            {isContactModalOpen && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg p-6 relative overflow-y-auto max-h-[90vh]">
                  <button
                    onClick={closeContactModal}
                    className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    aria-label="Close modal"
                  >
                    <XCircle size={24} />
                  </button>
                  <h3 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">
                    {currentContact ? 'Edit Contact' : 'Add New Contact'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="publicationName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Publication Name</label>
                      <input
                        type="text"
                        id="publicationName"
                        name="publicationName"
                        value={contactFormFields.publicationName}
                        onChange={handleContactFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., The Daily Bugle"
                      />
                    </div>
                    <div>
                      <label htmlFor="editor" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Editor</label>
                      <input
                        type="text"
                        id="editor"
                        name="editor"
                        value={contactFormFields.editor}
                        onChange={handleContactFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., J. Jonah Jameson"
                      />
                    </div>
                    <div>
                      <label htmlFor="contactInfo" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contact Info</label>
                      <input
                        type="text"
                        id="contactInfo"
                        name="contactInfo"
                        value={contactFormFields.contactInfo}
                        onChange={handleContactFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., editor@bugle.com, 555-123-4567"
                      />
                    </div>
                    <div>
                      <label htmlFor="deadlines" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Deadlines</label>
                      <input
                        type="text"
                        id="deadlines"
                        name="deadlines"
                        value={contactFormFields.deadlines}
                        onChange={handleContactFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., Daily 5 PM, Friday features by 12 PM"
                      />
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="acceptsFreelancers"
                        name="acceptsFreelancers"
                        checked={contactFormFields.acceptsFreelancers}
                        onChange={handleContactFormChange}
                        className="h-5 w-5 text-blue-600 rounded border-gray-300 dark:border-gray-700 focus:ring-blue-500"
                      />
                      <label htmlFor="acceptsFreelancers" className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">Accepts Freelancers</label>
                    </div>

                    {/* Multimedia Attachments Section */}
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Media Attachments (Local Preview Only)</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                        Note: For this demo, actual files are NOT uploaded to persistent storage. Only file names are saved.
                        For full functionality, a cloud storage service (e.g., Firebase Storage) would be required.
                      </p>

                      {/* Image Input */}
                      <div className="mb-4">
                        <label htmlFor="imageFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attach Image</label>
                        <input
                          type="file"
                          id="imageFile"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e, 'image')}
                          className="w-full text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-800 dark:file:text-blue-100 dark:hover:file:bg-blue-700"
                        />
                        {selectedImageFile && (
                          <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                            <FileImage size={16} className="mr-1 text-blue-400" />
                            Selected: {selectedImageFile.name}
                          </div>
                        )}
                        {selectedImageFile && (
                          <div className="mt-4 border border-gray-300 dark:border-gray-700 rounded-lg p-2 flex justify-center items-center overflow-hidden">
                            <img src={URL.createObjectURL(selectedImageFile)} alt="Selected Preview" className="max-w-full h-auto max-h-48 rounded" />
                          </div>
                        )}
                        {!selectedImageFile && contactFormFields.imageFileName && (
                           <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                            <FileImage size={16} className="mr-1 text-blue-400" />
                            Previously Attached: {contactFormFields.imageFileName}
                          </div>
                        )}
                      </div>

                      {/* Audio Input */}
                      <div className="mb-4">
                        <label htmlFor="audioFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attach Audio</label>
                        <input
                          type="file"
                          id="audioFile"
                          accept="audio/*"
                          onChange={(e) => handleFileChange(e, 'audio')}
                          className="w-full text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100 dark:file:bg-green-800 dark:file:text-green-100 dark:hover:file:bg-green-700"
                        />
                        {selectedAudioFile && (
                          <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                            <FileAudio size={16} className="mr-1 text-green-400" />
                            Selected: {selectedAudioFile.name}
                          </div>
                        )}
                        {selectedAudioFile && (
                          <div className="mt-4 border border-gray-300 dark:border-gray-700 rounded-lg p-2">
                            <audio controls src={URL.createObjectURL(selectedAudioFile)} className="w-full"></audio>
                          </div>
                        )}
                        {!selectedAudioFile && contactFormFields.audioFileName && (
                           <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                            <FileAudio size={16} className="mr-1 text-green-400" />
                            Previously Attached: {contactFormFields.audioFileName}
                          </div>
                        )}
                      </div>

                      {/* Video Input */}
                      <div>
                        <label htmlFor="videoFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Attach Video</label>
                        <input
                          type="file"
                          id="videoFile"
                          accept="video/*"
                          onChange={(e) => handleFileChange(e, 'video')}
                          className="w-full text-gray-900 dark:text-gray-100 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 dark:file:bg-purple-800 dark:file:text-purple-100 dark:hover:file:bg-purple-700"
                        />
                        {selectedVideoFile && (
                          <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                            <FileVideo size={16} className="mr-1 text-purple-400" />
                            Selected: {selectedVideoFile.name}
                          </div>
                        )}
                        {selectedVideoFile && (
                          <div className="mt-4 border border-gray-300 dark:border-gray-700 rounded-lg p-2 flex justify-center items-center overflow-hidden">
                            <video controls src={URL.createObjectURL(selectedVideoFile)} className="max-w-full h-auto max-h-48 rounded"></video>
                          </div>
                        )}
                         {!selectedVideoFile && contactFormFields.videoFileName && (
                           <div className="mt-2 text-sm text-gray-700 dark:text-gray-300 flex items-center">
                            <FileVideo size={16} className="mr-1 text-purple-400" />
                            Previously Attached: {contactFormFields.videoFileName}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-8 flex justify-end space-x-3">
                    <button
                      onClick={closeContactModal}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveContact}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                    >
                      {currentContact ? 'Update Contact' : 'Save Contact'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Contact Confirmation Modal */}
            {isDeletingContact && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-sm p-6 relative text-center">
                  <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Confirm Deletion</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-6">
                    Are you sure you want to delete the contact for **{contactToDelete?.publicationName}**? This action cannot be undone.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={handleCancelContactDelete}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteContact}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      case 'calendar':
        const daysInMonth = getDaysInMonth(currentYear, currentMonth);
        const firstDayOfMonth = daysInMonth[0].getDay(); // 0 for Sunday, 6 for Saturday
        const leadingBlanks = Array(firstDayOfMonth).fill(null);
        const trailingBlanks = Array(42 - (leadingBlanks.length + daysInMonth.length)).fill(null); // Ensure 6 rows in calendar grid

        return (
          <div className="p-6">
            <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-gray-100">Daily Action Planner</h2>
            {displayUserId}
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-8">
              Manage your schedule with the interactive Daily Action Planner. This calendar view allows you to track events, set times and locations, and note press approval contacts. Stay organized and never miss a deadline with integrated notifications and reminders.
            </p>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg mb-8">
              <div className="flex justify-between items-center mb-6">
                <button
                  onClick={handlePrevMonth}
                  className="p-2 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200"
                  aria-label="Previous Month"
                >
                  <ChevronLeft size={24} />
                </button>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {getMonthName(currentMonth)} {currentYear}
                </h3>
                <button
                  onClick={handleNextMonth}
                  className="p-2 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200"
                  aria-label="Next Month"
                >
                  <ChevronRight size={24} />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center font-medium text-gray-700 dark:text-gray-300 mb-4">
                {daysOfWeek.map(day => (
                  <div key={day} className="py-2">{day}</div>
                ))}
              </div>

              {eventsLoading ? (
                <div className="flex items-center justify-center h-64">
                  <p className="text-gray-600 dark:text-gray-300">Loading events...</p>
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-1">
                  {leadingBlanks.map((_, index) => (
                    <div key={`blank-leading-${index}`} className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500"></div>
                  ))}
                  {daysInMonth.map((dateObj, index) => {
                    const day = dateObj.getDate();
                    const fullDateString = localDateString(dateObj); // YYYY-MM-DD in local time
                    const dayEvents = events.filter(event => event.date === fullDateString);
                    const isToday = dateObj.toDateString() === new Date().toDateString();

                    return (
                      <div
                        key={index}
                        className={`aspect-square p-2 rounded-lg flex flex-col items-center justify-start relative overflow-hidden group
                          ${isToday ? 'bg-blue-200 dark:bg-blue-800' : 'bg-gray-50 dark:bg-gray-700'}
                          ${dayEvents.length > 0 ? 'border-2 border-blue-400 dark:border-blue-600' : 'border border-gray-200 dark:border-gray-600'}
                          hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200
                        `}
                      >
                        <div className={`text-xl font-bold ${isToday ? 'text-blue-800 dark:text-white' : 'text-gray-900 dark:text-gray-100'} mb-1`}>
                          {day}
                        </div>
                        <button
                          onClick={() => openEventModal(null, fullDateString)}
                          className="absolute top-1 right-1 p-1 rounded-full bg-blue-500 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          aria-label={`Add event on ${fullDateString}`}
                        >
                          <Plus size={16} />
                        </button>
                        <div className="flex flex-col items-center w-full overflow-y-auto custom-scrollbar">
                          {dayEvents.length > 0 ? (
                            dayEvents.map(event => (
                              <div key={event.id} className="w-full text-xs text-center bg-blue-400 dark:bg-blue-600 text-white rounded px-1 py-0.5 mt-1 truncate hover:bg-blue-500 dark:hover:bg-blue-700 transition-colors cursor-pointer group-hover:block"
                                onClick={() => openEventModal(event)}
                                title={`${event.title} (${event.time}) - ${event.location}`}
                              >
                                {event.title}
                              </div>
                            ))
                          ) : (
                            <span className="text-xs text-gray-500 dark:text-gray-400"></span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {trailingBlanks.map((_, index) => (
                    <div key={`blank-trailing-${index}`} className="aspect-square bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 dark:text-gray-500"></div>
                  ))}
                </div>
              )}
            </div>

            {/* Event Modal */}
            {isEventModalOpen && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg p-6 relative overflow-y-auto max-h-[90vh]">
                  <button
                    onClick={closeEventModal}
                    className="absolute top-4 right-4 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    aria-label="Close event modal"
                  >
                    <XCircle size={24} />
                  </button>
                  <h3 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">
                    {currentEvent ? 'Edit Event' : 'Add New Event'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="eventTitle" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Event Title</label>
                      <input
                        type="text"
                        id="eventTitle"
                        name="title"
                        value={eventFormFields.title}
                        onChange={handleEventFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., Press Conference"
                      />
                    </div>
                    <div>
                      <label htmlFor="eventDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
                      <input
                        type="date"
                        id="eventDate"
                        name="date"
                        value={eventFormFields.date}
                        onChange={handleEventFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="eventTime" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time</label>
                      <input
                        type="time"
                        id="eventTime"
                        name="time"
                        value={eventFormFields.time}
                        onChange={handleEventFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="eventLocation" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Location</label>
                      <input
                        type="text"
                        id="eventLocation"
                        name="location"
                        value={eventFormFields.location}
                        onChange={handleEventFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., City Hall, Room 301"
                      />
                    </div>
                    <div>
                      <label htmlFor="pressApprovalContact" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Press Approval Contact</label>
                      <input
                        type="text"
                        id="pressApprovalContact"
                        name="pressApprovalContact"
                        value={eventFormFields.pressApprovalContact}
                        onChange={handleEventFormChange}
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., Jane Doe (PR Manager)"
                      />
                    </div>
                    <div>
                      <label htmlFor="eventDescription" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                      <textarea
                        id="eventDescription"
                        name="description"
                        value={eventFormFields.description}
                        onChange={handleEventFormChange}
                        rows="3"
                        className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Details about the event..."
                      ></textarea>
                    </div>
                  </div>
                  <div className="mt-8 flex justify-end space-x-3">
                    <button
                      onClick={closeEventModal}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEvent}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
                    >
                      {currentEvent ? 'Update Event' : 'Save Event'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Event Confirmation Modal */}
            {isDeletingEvent && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-sm p-6 relative text-center">
                  <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">Confirm Deletion</h3>
                  <p className="text-gray-700 dark:text-gray-300 mb-6">
                    Are you sure you want to delete the event: **{eventToDelete?.title}** on **{eventToDelete?.date}**? This action cannot be undone.
                  </p>
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={handleCancelEventDelete}
                      className="px-6 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteEvent}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
            
          </div>
        );
      case 'media-library':
        return (
          <div className="p-6">
            <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-gray-100">Media Library</h2>
            {displayUserId}
            {renderMediaTools()}
          </div>
        );
      case 'assignments':
        return (
          <div className="p-6">
            <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-gray-100">Assignments</h2>
            {displayUserId}
            {renderAssignmentsBlock()}
          </div>
        );
      case 'settings':
        return (
          <div className="p-6">
            <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-gray-100">Settings</h2>
            {displayUserId}
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
              Configure your Dirttt Nap News desk here. Adjust application preferences, manage notifications, and customize your dashboard for quick access to most-used forms and recent activities.
            </p>
            <div className="mt-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">Display Preferences</h3>
              <div className="flex items-center justify-between">
                <span className="text-gray-800 dark:text-gray-200">Dark Mode</span>
                <button
                  onClick={toggleDarkMode}
                  className="p-2 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label="Toggle dark mode"
                >
                  {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                </button>
              </div>
            </div>
            <div className="mt-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center"><KeyRound className="mr-2 text-yellow-500" size={22} /> AI helpers (optional)</h3>
              <p className="text-gray-700 dark:text-gray-300 text-sm mb-4">
                Image OCR and "Draft Body with AI" use Google Gemini. No key ships with the newsroom. To switch them on, paste your own Gemini API key below.
                It is stored only in this browser and sent only to Google when you use those two buttons.
              </p>
              {hasGeminiKey ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-green-700 dark:text-green-300 font-medium">A key is saved in this browser.</span>
                  <button onClick={() => { setGeminiKey(''); setHasGeminiKey(false); }} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">Remove key</button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-3">
                  <input type="password" autoComplete="off" value={geminiKeyInput} onChange={(e) => setGeminiKeyInput(e.target.value)} placeholder="Gemini API key" className="flex-1 p-3 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-blue-500 focus:border-blue-500" />
                  <button onClick={() => { if (geminiKeyInput.trim()) { setGeminiKey(geminiKeyInput); setGeminiKeyInput(''); setHasGeminiKey(true); } }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save key</button>
                </div>
              )}
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans">
      {/* Main navigation sidebar */}
      <nav className="bg-white dark:bg-gray-800 w-full lg:w-64 p-4 shadow-lg lg:shadow-md lg:flex-shrink-0">
        <a href="../index.html?room=radio" className="flex items-center gap-2 mb-4 px-3 py-2 rounded-full bg-blue-50 dark:bg-gray-700 text-blue-700 dark:text-blue-200 font-semibold hover:bg-yellow-100 dark:hover:bg-gray-600 w-max">
          <ArrowLeft size={18} /> Back to the studio
        </a>
        <div className="flex items-center mb-6 py-2">
          <div className="mr-3 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 p-2 shadow"><Radio className="text-yellow-400" size={30} /></div>
          <div>
            <h1 className="text-2xl font-extrabold text-blue-700 dark:text-blue-200 leading-tight">Dirttt Nap News</h1>
            <p className="text-xs font-bold tracking-widest text-orange-600 dark:text-orange-400">WDNR 66.6 FM &middot; DIRTTT NAP RADIO</p>
          </div>
        </div>
        <ul className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 -mx-1 px-1">
          {[{ name: 'Palor Tricks n Smoke Screens', icon: CloudFog, key: 'palor-tricks', featured: true },
            { name: 'Forms', icon: Files, key: 'forms' },
            { name: 'Calendar', icon: Calendar, key: 'calendar' },
            { name: 'Media Library', icon: Image, key: 'media-library' },
            { name: 'Assignments', icon: ClipboardList, key: 'assignments' },
            { name: 'Settings', icon: Settings, key: 'settings' },
          ].map((item) => (
            <li key={item.key} className="shrink-0 lg:shrink">
              <button
                onClick={() => { setActiveSection(item.key); try { history.replaceState(null, '', '#' + item.key); } catch (e) { /* ignore */ } }}
                className={`flex items-center w-full p-3 rounded-lg text-lg font-medium transition-colors duration-200 whitespace-nowrap lg:whitespace-normal text-left
                  ${item.featured
                    ? (activeSection === item.key
                      ? 'bg-gradient-to-r from-orange-500 to-yellow-400 text-white font-extrabold shadow-md'
                      : 'bg-orange-50 dark:bg-gray-700 text-orange-700 dark:text-orange-300 font-bold border-2 border-orange-300 hover:bg-orange-100')
                    : activeSection === item.key
                    ? 'bg-blue-100 dark:bg-blue-700 text-blue-700 dark:text-white shadow-inner'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
              >
                <item.icon className="mr-3 shrink-0" size={20} />
                {item.featured ? <span>{item.name}<sup className="text-xs">™</sup></span> : item.name}
              </button>
            </li>
          ))}
        </ul>
        {/* Dark/Light Mode Toggle in sidebar */}
        <div className="hidden lg:block mt-8 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={toggleDarkMode}
            className="flex items-center w-full p-3 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? <Sun className="mr-3" size={20} /> : <Moon className="mr-3" size={20} />}
            {isDarkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </nav>

      {/* Main content area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-4rem)]">
          {renderContent()}
        </div>
        {renderSharedModals()}
      </main>
    </div>
  );
};

export default App;