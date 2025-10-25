// Enhanced data validation and recovery utilities
function validateProjects(projects) {
  if (!Array.isArray(projects)) {
    console.warn('Invalid projects data, resetting to array');
    return [];
  }
  
  return projects.filter(project => 
    project && 
    project.id && 
    project.title && 
    project.mediaUrl &&
    typeof project.title === 'string'
  ).map(project => ({
    id: project.id,
    title: project.title.trim() || 'Untitled Project',
    client: project.client || 'Unknown Client',
    category: project.category || 'Uncategorized',
    mediaType: project.mediaType || 'image',
    mediaUrl: project.mediaUrl,
    description: project.description || '',
    year: project.year || new Date().getFullYear().toString(),
    role: project.role || '',
    tools: Array.isArray(project.tools) ? project.tools : [],
    testimonial: project.testimonial || '',
    testimonialClient: project.testimonialClient || '',
    createdAt: project.createdAt || new Date().toISOString(),
    lastUpdated: new Date().toISOString()
  }));
}

// Auto-recovery system
function initializeDataRecovery() {
  // Check data integrity setiap load
  setTimeout(async () => {
    try {
      let projects = [];
      
      // Try localStorage first
      try {
        const localData = localStorage.getItem('portfolioProjects');
        projects = localData ? JSON.parse(localData) : [];
      } catch (error) {
        console.error('Error reading localStorage:', error);
      }
      
      // Validate and fix data
      const validatedProjects = validateProjects(projects);
      
      // If data is corrupted or empty, load defaults
      if (validatedProjects.length === 0) {
        console.log('No valid projects found, loading defaults');
        const defaultProjects = getDefaultProjects();
        saveProjects(defaultProjects);
        
        // Show notification to user
        if (typeof showNotification === 'function') {
          showNotification('Data dipulihkan ke pengaturan default', 'info');
        }
      } else if (validatedProjects.length !== projects.length) {
        // Some projects were filtered out - save cleaned data
        saveProjects(validatedProjects);
        console.log(`Data cleaned: ${projects.length - validatedProjects.length} invalid projects removed`);
      }
      
    } catch (error) {
      console.error('Data recovery failed:', error);
    }
  }, 1000);
}

// Backup system
function createBackup() {
  try {
    const projects = JSON.parse(localStorage.getItem('portfolioProjects') || '[]');
    const settings = JSON.parse(localStorage.getItem('portfolioSettings') || '{}');
    
    const backupData = {
      projects: projects,
      settings: settings,
      timestamp: new Date().toISOString(),
      version: '1.2.1'
    };
    
    localStorage.setItem('portfolioBackup', JSON.stringify(backupData));
    console.log('✅ Backup created');
    
    return backupData;
  } catch (error) {
    console.error('Backup creation failed:', error);
    return null;
  }
}

// Restore from backup
function restoreBackup() {
  try {
    const backupData = JSON.parse(localStorage.getItem('portfolioBackup') || '{}');
    
    if (backupData.projects) {
      localStorage.setItem('portfolioProjects', JSON.stringify(backupData.projects));
    }
    
    if (backupData.settings) {
      localStorage.setItem('portfolioSettings', JSON.stringify(backupData.settings));
    }
    
    console.log('✅ Backup restored');
    return true;
  } catch (error) {
    console.error('Backup restoration failed:', error);
    return false;
  }
}