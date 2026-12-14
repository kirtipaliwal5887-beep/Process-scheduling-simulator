/**
 * Process Pair CPU Process Scheduling Simulator Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- INITIAL DATA & STATE ---
  let processes = [
    { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 3, colorClass: 'p-color-1' },
    { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 1, colorClass: 'p-color-2' },
    { id: 'P3', arrivalTime: 2, burstTime: 8, priority: 4, colorClass: 'p-color-3' },
    { id: 'P4', arrivalTime: 3, burstTime: 6, priority: 2, colorClass: 'p-color-4' }
  ];

  let nextProcessNum = 5; // To increment process IDs (P5, P6...)
  
  // Simulation Player States
  let simStates = [];          // Chronological array of states at every clock tick
  let currentTick = 0;         // Current clock tick unit
  let isPlaying = false;       // Play/Pause toggle
  let playbackInterval = null; // Timer reference
  let playbackSpeed = 1000;    // Milliseconds per tick

  // Global settings
  let selectedAlgo = 'fcfs';
  let timeQuantum = 2;
  let priorityMode = 'low-is-high'; // Toggle switch: true = low-is-high

  // Color options pool (1 to 8)
  const colorPool = ['p-color-1', 'p-color-2', 'p-color-3', 'p-color-4', 'p-color-5', 'p-color-6', 'p-color-7', 'p-color-8'];

  // --- DOM ELEMENT REFERENCES ---
  const algoSelect = document.getElementById('algo-select');
  const quantumContainer = document.getElementById('quantum-container');
  const timeQuantumInput = document.getElementById('time-quantum');
  const priorityModeContainer = document.getElementById('priority-mode-container');
  const prioritySwitch = document.getElementById('priority-switch');
  const processPriorityContainer = document.getElementById('process-priority-container');
  
  const inputArrivalTime = document.getElementById('arrival-time');
  const inputBurstTime = document.getElementById('burst-time');
  const inputPriority = document.getElementById('process-priority');
  
  const btnAddProcess = document.getElementById('btn-add-process');
  const btnRandomProcesses = document.getElementById('btn-random-processes');
  const btnResetAll = document.getElementById('btn-reset-all');
  
  const dashboardTitleText = document.getElementById('dashboard-title-text');
  const timeTicker = document.getElementById('time-ticker');
  
  const btnPlayerReset = document.getElementById('btn-player-reset');
  const btnPlayerPrev = document.getElementById('btn-player-prev');
  const btnPlayerToggle = document.getElementById('btn-player-toggle');
  const btnPlayerNext = document.getElementById('btn-player-next');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const speedSelect = document.getElementById('speed-select');
  const btnInstantRun = document.getElementById('btn-instant-run');
  
  const readyQueueList = document.getElementById('ready-queue-list');
  const readyQueueCount = document.getElementById('ready-queue-count');
  const cpuCoreUnit = document.getElementById('cpu-core-unit');
  const cpuCoreDisplay = document.getElementById('cpu-core-display');
  const cpuStatusLabel = document.getElementById('cpu-status-label');
  const futureQueueList = document.getElementById('future-queue-list');
  const futureQueueCount = document.getElementById('future-queue-count');
  
  const ganttTimeline = document.getElementById('gantt-timeline');
  
  const statAvgTat = document.getElementById('stat-avg-tat');
  const statAvgWt = document.getElementById('stat-avg-wt');
  const statAvgRt = document.getElementById('stat-avg-rt');
  const statCpuUtil = document.getElementById('stat-cpu-util');
  
  const processTableBody = document.getElementById('process-table-body');
  
  const btnCompareAll = document.getElementById('btn-compare-all');
  const chartAvgTat = document.getElementById('chart-avg-tat');
  const chartAvgWt = document.getElementById('chart-avg-wt');
  const chartCpuUtil = document.getElementById('chart-cpu-util');
  const comparisonWinnerCard = document.getElementById('comparison-winner-card');
  const comparisonWinnerTitle = document.getElementById('comparison-winner-title');
  const comparisonWinnerExplanation = document.getElementById('comparison-winner-explanation');

  // --- INITIALIZATION ---
  function init() {
    setupEventListeners();
    updateAlgoControls();
    resetSimulation();
  }

  // --- INTERACTION EVENT LISTENERS ---
  function setupEventListeners() {
    // Algorithm dropdown change
    algoSelect.addEventListener('change', (e) => {
      selectedAlgo = e.target.value;
      updateAlgoControls();
      resetSimulation();
    });

    // Time quantum edit
    timeQuantumInput.addEventListener('change', (e) => {
      let val = parseInt(e.target.value);
      if (isNaN(val) || val < 1) val = 2;
      timeQuantum = val;
      timeQuantumInput.value = val;
      resetSimulation();
    });

    // Priority order switch
    prioritySwitch.addEventListener('change', (e) => {
      priorityMode = e.target.checked ? 'low-is-high' : 'high-is-low';
      resetSimulation();
    });

    // Add process button
    btnAddProcess.addEventListener('click', () => {
      const at = parseInt(inputArrivalTime.value);
      const bt = parseInt(inputBurstTime.value);
      const pr = parseInt(inputPriority.value);

      if (isNaN(at) || at < 0) {
        alert('Please enter a valid non-negative Arrival Time.');
        return;
      }
      if (isNaN(bt) || bt < 1) {
        alert('Please enter a valid positive Burst Time.');
        return;
      }
      
      const priorityVal = isNaN(pr) ? 1 : pr;
      const color = colorPool[(nextProcessNum - 1) % colorPool.length];

      processes.push({
        id: `P${nextProcessNum++}`,
        arrivalTime: at,
        burstTime: bt,
        priority: priorityVal,
        colorClass: color
      });

      // Clear/Reset input values
      inputArrivalTime.value = 0;
      inputBurstTime.value = 5;
      inputPriority.value = 1;

      resetSimulation();
    });

    // Random generator
    btnRandomProcesses.addEventListener('click', () => {
      generateRandomProcesses();
    });

    // Reset workspace
    btnResetAll.addEventListener('click', () => {
      processes = [];
      nextProcessNum = 1;
      resetSimulation();
    });

    // Instant Run button
    btnInstantRun.addEventListener('click', () => {
      pauseSimulation();
      runInstantSimulation();
    });

    // Player Toggle (Play/Pause)
    btnPlayerToggle.addEventListener('click', () => {
      if (isPlaying) {
        pauseSimulation();
      } else {
        playSimulation();
      }
    });

    // Player Forward Step
    btnPlayerNext.addEventListener('click', () => {
      pauseSimulation();
      stepForward();
    });

    // Player Backward Step
    btnPlayerPrev.addEventListener('click', () => {
      pauseSimulation();
      stepBackward();
    });

    // Player Reset
    btnPlayerReset.addEventListener('click', () => {
      resetSimulation();
    });

    // Speed multiplier edit
    speedSelect.addEventListener('change', (e) => {
      playbackSpeed = parseInt(e.target.value);
      if (isPlaying) {
        pauseSimulation();
        playSimulation();
      }
    });

    // Benchmark comparison button
    btnCompareAll.addEventListener('click', () => {
      runBenchmarkComparison();
    });
  }

  // --- ALGORITHM UI STATE TOGGLERS ---
  function updateAlgoControls() {
    // Quantum Visibility
    if (selectedAlgo === 'rr') {
      quantumContainer.style.display = 'block';
    } else {
      quantumContainer.style.display = 'none';
    }

    // Priority switches Visibility
    if (selectedAlgo.toLowerCase().includes('priority')) {
      priorityModeContainer.style.display = 'flex';
      processPriorityContainer.style.display = 'block';
      
      // Update table header visibility
      document.querySelectorAll('.priority-header').forEach(el => el.style.display = 'table-cell');
    } else {
      priorityModeContainer.style.display = 'none';
      processPriorityContainer.style.display = 'none';
      
      document.querySelectorAll('.priority-header').forEach(el => el.style.display = 'none');
    }

    // Update title bar text
    const optText = algoSelect.options[algoSelect.selectedIndex].text;
    dashboardTitleText.innerText = optText;
  }

  // --- RANDOM WORKLOAD GENERATOR ---
  function generateRandomProcesses() {
    processes = [];
    nextProcessNum = 1;
    
    // Generate 4 to 6 random processes
    const count = Math.floor(Math.random() * 3) + 4; // 4, 5, or 6
    
    // Keep arrival times reasonably distributed
    let currentArrival = 0;

    for (let i = 0; i < count; i++) {
      const at = currentArrival;
      const bt = Math.floor(Math.random() * 8) + 2; // Burst 2 to 9
      const pr = Math.floor(Math.random() * 5) + 1; // Priority 1 to 5
      const color = colorPool[i % colorPool.length];

      processes.push({
        id: `P${nextProcessNum++}`,
        arrivalTime: at,
        burstTime: bt,
        priority: pr,
        colorClass: color
      });

      // Increment arrival for next process slightly
      currentArrival += Math.floor(Math.random() * 3); // 0, 1, or 2 units later
    }

    resetSimulation();
  }

  // --- STEP-BY-STEP SIMULATION ENGINE (TICK-BY-TICK TRACER) ---
  /**
   * Generates step-by-step state snapshots for accurate ready queue visualization.
   * Runs the algorithm mathematically, then records the exact OS state on every integer tick.
   */
  function generateSimulationTrace() {
    simStates = [];
    currentTick = 0;

    if (processes.length === 0) {
      simStates.push({
        t: 0,
        cpu: null,
        readyQueue: [],
        futureQueue: [],
        completed: [],
        remainingTimes: {},
        ganttTimeline: []
      });
      return;
    }

    // First, run the pure algorithm to get final timeline and metrics
    const results = runAlgorithm(selectedAlgo, processes);
    const finalTimeline = results.timeline;
    
    // Calculate final time limit
    const totalTime = finalTimeline.length > 0 ? finalTimeline[finalTimeline.length - 1].end : 0;
    
    // Process mappings for quick lookup
    const processMap = {};
    processes.forEach(p => {
      processMap[p.id] = { ...p, remainingTime: p.burstTime };
    });

    // Stateful simulators depending on the algorithm to rebuild precise ready queues per clock tick
    // In OS context, a ready queue is built statefully based on arrival order and quantum completions.
    // Let's implement a clean simulation run unit-by-unit to construct the exact queues.
    
    let t = 0;
    let activeJob = null;
    let rrReadyQueue = []; // Stateful queue for Round Robin
    let rrVisited = new Set();

    // Helper to push new arrivals for Round Robin
    const enqueueRRArrivals = (time) => {
      const sortedArrivals = processes
        .filter(p => p.arrivalTime <= time && !rrVisited.has(p.id))
        .sort((a, b) => {
          if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
          return a.id.localeCompare(b.id, undefined, { numeric: true });
        });

      sortedArrivals.forEach(p => {
        rrReadyQueue.push({ id: p.id, arrivalTime: p.arrivalTime, burstTime: p.burstTime, priority: p.priority, remainingTime: p.burstTime });
        rrVisited.add(p.id);
      });
    };

    // Pre-seed Round Robin first arrival
    if (selectedAlgo === 'rr' && processes.length > 0) {
      const sorted = [...processes].sort((a,b) => a.arrivalTime - b.arrivalTime);
      enqueueRRArrivals(sorted[0].arrivalTime);
    }

    let rrQuantumUsed = 0;

    while (t <= totalTime) {
      // 1. Identify which process is running inside CPU at this integer step [t, t+1]
      let currentCPUJobId = null;
      const activeBlock = finalTimeline.find(b => t >= b.start && t < b.end);
      
      if (activeBlock && activeBlock.id !== 'IDLE') {
        currentCPUJobId = activeBlock.id;
      }

      // 2. Identify completed processes at or before time t
      const completed = [];
      // Identify future arrivals (arriving strictly after time t)
      const future = [];
      // Identify arrived processes that are not finished
      const arrivedActive = [];

      processes.forEach(p => {
        // Calculate remaining time at this time tick t
        // Look at timeline blocks before time t to count total time allocated to this process
        let executedTime = 0;
        finalTimeline.forEach(b => {
          if (b.id === p.id) {
            // Find overlap of block [b.start, b.end] with [0, t]
            const overlapStart = Math.max(b.start, 0);
            const overlapEnd = Math.min(b.end, t);
            if (overlapEnd > overlapStart) {
              executedTime += (overlapEnd - overlapStart);
            }
          }
        });

        const remaining = Math.max(0, p.burstTime - executedTime);

        const pState = {
          ...p,
          remainingTime: remaining
        };

        if (p.arrivalTime > t) {
          future.push(pState);
        } else if (remaining === 0) {
          completed.push(pState);
        } else {
          arrivedActive.push(pState);
        }
      });

      // 3. Construct the Ready Queue based on algorithm sort order
      let ready = [];

      if (currentCPUJobId) {
        // Ready processes are those arrived and active, excluding the one currently in the CPU
        const candidates = arrivedActive.filter(p => p.id !== currentCPUJobId);

        if (selectedAlgo === 'fcfs') {
          // Sort by arrival, then ID
          ready = candidates.sort((a, b) => {
            if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } 
        else if (selectedAlgo === 'sjf') {
          // Sort by original burst time, then ID
          ready = candidates.sort((a, b) => {
            if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } 
        else if (selectedAlgo === 'srtf') {
          // Preemptive SJF: Sort by remaining time, then ID
          ready = candidates.sort((a, b) => {
            if (a.remainingTime !== b.remainingTime) return a.remainingTime - b.remainingTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } 
        else if (selectedAlgo.toLowerCase().includes('priority')) {
          // Sort by priority mode, then arrival time, then ID
          ready = candidates.sort((a, b) => {
            if (a.priority !== b.priority) {
              if (priorityMode === 'low-is-high') {
                return a.priority - b.priority;
              } else {
                return b.priority - a.priority;
              }
            }
            if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } 
        else if (selectedAlgo === 'rr') {
          // Stateful queue trace for Round Robin
          // Let's filter rrReadyQueue to only include active processes (excluding running one)
          // To keep simulation synced, let's step the Round Robin queue at each integer increment
          ready = rrReadyQueue.filter(p => p.id !== currentCPUJobId).map(q => arrivedActive.find(a => a.id === q.id)).filter(Boolean);
        }
      } else {
        // If CPU is idle, all active arrived processes are in ready queue
        if (selectedAlgo === 'rr') {
          ready = [...rrReadyQueue].map(q => arrivedActive.find(a => a.id === q.id)).filter(Boolean);
        } else if (selectedAlgo === 'fcfs') {
          ready = arrivedActive.sort((a, b) => {
            if (a.arrivalTime !== b.arrivalTime) return a.arrivalTime - b.arrivalTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } else if (selectedAlgo === 'sjf') {
          ready = arrivedActive.sort((a, b) => {
            if (a.burstTime !== b.burstTime) return a.burstTime - b.burstTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } else if (selectedAlgo === 'srtf') {
          ready = arrivedActive.sort((a, b) => {
            if (a.remainingTime !== b.remainingTime) return a.remainingTime - b.remainingTime;
            return a.id.localeCompare(b.id, undefined, { numeric: true });
          });
        } else if (selectedAlgo.toLowerCase().includes('priority')) {
          ready = arrivedActive.sort((a, b) => {
            if (a.priority !== b.priority) {
              return priorityMode === 'low-is-high' ? a.priority - b.priority : b.priority - a.priority;
            }
            return a.arrivalTime - b.arrivalTime;
          });
        }
      }

      // Record this snapshot state
      const ganttSnapshot = [];
      finalTimeline.forEach(b => {
        if (b.end <= t) {
          // Completely in the past
          ganttSnapshot.push({ ...b });
        } else if (b.start < t && b.end > t) {
          // Block is currently executing: slice it to end at current t
          ganttSnapshot.push({ ...b, end: t });
        }
      });

      simStates.push({
        t,
        cpu: currentCPUJobId,
        cpuRemaining: currentCPUJobId ? arrivedActive.find(p => p.id === currentCPUJobId).remainingTime : 0,
        readyQueue: [...ready],
        futureQueue: [...future].sort((a, b) => a.arrivalTime - b.arrivalTime),
        completed: [...completed],
        ganttTimeline: ganttSnapshot
      });

      // Stateful queue increments for Round Robin simulation at t -> t+1
      if (selectedAlgo === 'rr') {
        enqueueRRArrivals(t + 1);

        if (currentCPUJobId) {
          rrQuantumUsed++;
          const activeQItem = rrReadyQueue.find(p => p.id === currentCPUJobId);
          if (activeQItem) {
            activeQItem.remainingTime -= 1;
            
            // Check quantum expiration or completed
            if (activeQItem.remainingTime === 0) {
              // Completed! Remove from rrQueue
              rrReadyQueue = rrReadyQueue.filter(p => p.id !== currentCPUJobId);
              rrQuantumUsed = 0;
            } else if (rrQuantumUsed === timeQuantum) {
              // Quantum expired! Re-enqueue after newly arrived processes
              rrReadyQueue = rrReadyQueue.filter(p => p.id !== currentCPUJobId);
              rrReadyQueue.push(activeQItem);
              rrQuantumUsed = 0;
            }
          }
        } else {
          rrQuantumUsed = 0;
        }
      }

      t++;
    }
  }

  // --- ALGORITHM WRAPPER ROUTER ---
  function runAlgorithm(algoKey, dataList) {
    const opts = {
      timeQuantum: timeQuantum,
      priorityMode: priorityMode
    };

    switch (algoKey) {
      case 'fcfs':
        return SchedulingAlgorithms.fcfs(dataList);
      case 'sjf':
        return SchedulingAlgorithms.sjf(dataList);
      case 'srtf':
        return SchedulingAlgorithms.srtf(dataList);
      case 'rr':
        return SchedulingAlgorithms.rr(dataList, opts);
      case 'priorityNonPreemptive':
        return SchedulingAlgorithms.priorityNonPreemptive(dataList, opts);
      case 'priorityPreemptive':
        return SchedulingAlgorithms.priorityPreemptive(dataList, opts);
      default:
        return SchedulingAlgorithms.fcfs(dataList);
    }
  }

  // --- SIMULATOR RENDER ENGINE ---
  function renderState(stateIndex) {
    if (simStates.length === 0 || stateIndex >= simStates.length) return;
    
    const state = simStates[stateIndex];

    // 1. Update clock ticker
    timeTicker.innerText = `${state.t}.0s`;

    // 2. Render CPU display
    if (state.cpu) {
      const activeProcess = processes.find(p => p.id === state.cpu);
      cpuCoreUnit.className = 'cpu-core-container active';
      
      cpuCoreDisplay.innerHTML = `
        <div class="cpu-current-p-badge ${activeProcess.colorClass}">${activeProcess.id}</div>
        <span class="cpu-p-id">${activeProcess.id}</span>
        <span class="cpu-p-rem">rem: ${state.cpuRemaining}s</span>
      `;
      cpuStatusLabel.style.display = 'none';
    } else {
      cpuCoreUnit.className = 'cpu-core-container';
      cpuCoreDisplay.innerHTML = `
        <span class="cpu-status-text" id="cpu-status-label">IDLE</span>
      `;
    }

    // 3. Render Ready Queue list
    readyQueueCount.innerText = state.readyQueue.length;
    readyQueueList.innerHTML = '';
    
    if (state.readyQueue.length === 0) {
      readyQueueList.innerHTML = '<div style="font-size:0.75rem; color:var(--text-muted); text-align:center; padding:1.5rem;">Queue Empty</div>';
    } else {
      state.readyQueue.forEach(p => {
        const item = document.createElement('div');
        item.className = 'queue-card';
        
        let priorityLabel = '';
        if (selectedAlgo.toLowerCase().includes('priority')) {
          priorityLabel = `<span style="font-weight:700; color:var(--accent-amber);">Prio: ${p.priority}</span> | `;
        }

        item.innerHTML = `
          <div class="process-badge ${p.colorClass}">${p.id}</div>
          <div class="queue-card-details">
            <span class="queue-card-title">${p.id}</span>
            <span class="queue-card-meta">${priorityLabel}Rem: ${p.remainingTime}s</span>
          </div>
        `;
        readyQueueList.appendChild(item);
      });
    }

    // 4. Render Future Arrivals
    futureQueueCount.innerText = state.futureQueue.length;
    futureQueueList.innerHTML = '';

    if (state.futureQueue.length === 0) {
      futureQueueList.innerHTML = '<div style="font-size:0.75rem; color:var(--text-muted); text-align:center; padding:1.5rem;">No upcoming arrivals</div>';
    } else {
      state.futureQueue.forEach(p => {
        const item = document.createElement('div');
        item.className = 'queue-card';
        item.style.borderStyle = 'dashed';
        item.style.opacity = '0.6';

        item.innerHTML = `
          <div class="process-badge ${p.colorClass}">${p.id}</div>
          <div class="queue-card-details">
            <span class="queue-card-title">${p.id}</span>
            <span class="queue-card-meta">Arrives at: ${p.arrivalTime}s</span>
          </div>
        `;
        futureQueueList.appendChild(item);
      });
    }

    // 5. Render Dynamic Gantt chart builder
    ganttTimeline.innerHTML = '';
    
    if (state.ganttTimeline.length === 0) {
      ganttTimeline.innerHTML = '<div style="font-size:0.85rem; color:var(--text-muted); display:flex; align-items:center; height:44px; width:100%; justify-content:center;">Awaiting start...</div>';
    } else {
      // Calculate sum of durations to apply flex widths
      const totalSec = state.t;
      
      state.ganttTimeline.forEach((block, index) => {
        const duration = block.end - block.start;
        if (duration <= 0) return;

        const blockDiv = document.createElement('div');
        
        // Sizing proportion based on duration
        blockDiv.style.flexGrow = duration;
        blockDiv.style.width = `${duration * 32}px`; // Min width hint

        if (block.id === 'IDLE') {
          blockDiv.className = 'gantt-block gantt-idle';
          blockDiv.innerHTML = `<span class="gantt-block-label">Idle</span>`;
        } else {
          const p = processes.find(proc => proc.id === block.id);
          blockDiv.className = `gantt-block ${p ? p.colorClass : ''}`;
          blockDiv.innerHTML = `<span class="gantt-block-label">${block.id}</span>`;
        }

        // Add tick indicator at the start of block
        const tickStart = document.createElement('span');
        tickStart.className = 'gantt-tick';
        tickStart.innerText = block.start;
        tickStart.style.left = '0';
        blockDiv.appendChild(tickStart);

        // If it is the last block, also add tick at the end
        if (index === state.ganttTimeline.length - 1) {
          const tickEnd = document.createElement('span');
          tickEnd.className = 'gantt-tick gantt-tick-end';
          tickEnd.innerText = block.end;
          blockDiv.appendChild(tickEnd);
        }

        ganttTimeline.appendChild(blockDiv);
      });
    }

    // 6. Synchronize stats cards and numerical table
    // Let's render the data table matching the current tick!
    renderProcessTableAtTick(state.t);
  }

  // --- METRICS TABLE SYNCRONIZER ---
  function renderProcessTableAtTick(t) {
    processTableBody.innerHTML = '';
    
    if (processes.length === 0) {
      processTableBody.innerHTML = '<tr><td colspan="9" style="text-align:center; color:var(--text-muted);">No processes available. Add one above!</td></tr>';
      
      // Clear summary stats
      statAvgTat.innerText = '0.00';
      statAvgWt.innerText = '0.00';
      statAvgRt.innerText = '0.00';
      statCpuUtil.innerText = '0.0%';
      return;
    }

    // Get final mathematical results to extract calculated scheduling properties
    const finalResults = runAlgorithm(selectedAlgo, processes);
    const completedList = finalResults.completedProcesses;
    const finalStats = finalResults.stats;

    // Render stats
    // Note: If we are actively running the simulation, we only want to show statistics of processes that have *actually* finished by time t!
    // This adds incredible academic value as they can see the averages improve as the clock ticks!
    const activeFinished = completedList.filter(p => p.completionTime <= t);
    
    if (activeFinished.length > 0) {
      let sumTAT = 0;
      let sumWT = 0;
      let sumRT = 0;

      activeFinished.forEach(p => {
        sumTAT += p.turnaroundTime;
        sumWT += p.waitingTime;
        sumRT += p.responseTime;
      });

      statAvgTat.innerText = (sumTAT / activeFinished.length).toFixed(2);
      statAvgWt.innerText = (sumWT / activeFinished.length).toFixed(2);
      statAvgRt.innerText = (sumRT / activeFinished.length).toFixed(2);
    } else {
      statAvgTat.innerText = '0.00';
      statAvgWt.innerText = '0.00';
      statAvgRt.innerText = '0.00';
    }

    // Calculate CPU utilization in range [0, t] from active timeline snapshot
    const activeTimeline = simStates[currentTick] ? simStates[currentTick].ganttTimeline : [];
    let busySec = 0;
    activeTimeline.forEach(b => {
      if (b.id !== 'IDLE') {
        busySec += (b.end - b.start);
      }
    });
    const currentUtil = t > 0 ? (busySec / t) * 100 : 0;
    statCpuUtil.innerText = `${currentUtil.toFixed(1)}%`;

    // Render table rows
    processes.forEach(p => {
      const finalPData = completedList.find(c => c.id === p.id);
      
      const row = document.createElement('tr');
      
      const isFinished = finalPData && finalPData.completionTime <= t;
      const isStarted = finalPData && finalPData.firstStart <= t;

      const ctText = isFinished ? `${finalPData.completionTime}s` : '<span style="color:var(--text-muted); font-size:0.8rem;">Executing...</span>';
      const tatText = isFinished ? `${finalPData.turnaroundTime}s` : '-';
      const wtText = isFinished ? `${finalPData.waitingTime}s` : '-';
      const rtText = isStarted ? `${finalPData.responseTime}s` : '-';

      const showPriority = selectedAlgo.toLowerCase().includes('priority');
      const priorityCell = showPriority ? `<td>${p.priority}</td>` : '';

      row.innerHTML = `
        <td>
          <span style="display:inline-block; width:10px; height:10px; border-radius:50%; margin-right:8px;" class="${p.colorClass}"></span>
          <strong>${p.id}</strong>
        </td>
        <td>${p.arrivalTime}s</td>
        <td>${p.burstTime}s</td>
        ${priorityCell}
        <td>${ctText}</td>
        <td>${tatText}</td>
        <td>${wtText}</td>
        <td>${rtText}</td>
        <td>
          <button class="btn-table-icon btn-delete-process" data-id="${p.id}" title="Remove Process">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </td>
      `;

      // Bind delete action
      row.querySelector('.btn-delete-process').addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        processes = processes.filter(proc => proc.id !== id);
        resetSimulation();
      });

      processTableBody.appendChild(row);
    });
  }

  // --- PLAYBACK CONTROLLER ACTIONS ---
  function resetSimulation() {
    pauseSimulation();
    
    // Regenerate step snapshots
    generateSimulationTrace();
    
    currentTick = 0;
    renderState(currentTick);
    
    // Toggle player icons
    playIcon.style.display = 'block';
    pauseIcon.style.display = 'none';
  }

  function playSimulation() {
    if (simStates.length <= 1) return;
    
    isPlaying = true;
    playIcon.style.display = 'none';
    pauseIcon.style.display = 'block';
    btnPlayerToggle.classList.add('active');

    playbackInterval = setInterval(() => {
      if (currentTick < simStates.length - 1) {
        stepForward();
      } else {
        pauseSimulation();
      }
    }, playbackSpeed);
  }

  function pauseSimulation() {
    isPlaying = false;
    playIcon.style.display = 'block';
    pauseIcon.style.display = 'none';
    btnPlayerToggle.classList.remove('active');

    if (playbackInterval) {
      clearInterval(playbackInterval);
      playbackInterval = null;
    }
  }

  function stepForward() {
    if (currentTick < simStates.length - 1) {
      currentTick++;
      renderState(currentTick);
    }
  }

  function stepBackward() {
    if (currentTick > 0) {
      currentTick--;
      renderState(currentTick);
    }
  }

  function runInstantSimulation() {
    resetSimulation();
    currentTick = simStates.length - 1;
    renderState(currentTick);
  }

  // --- COMPARISON ENGINE & BENCHMARKING DECK ---
  function runBenchmarkComparison() {
    if (processes.length === 0) {
      alert('Please add some processes to benchmark.');
      return;
    }

    const algosToRun = [
      { key: 'fcfs', name: 'FCFS' },
      { key: 'sjf', name: 'SJF' },
      { key: 'srtf', name: 'SRTF (Preemptive)' },
      { key: 'rr', name: `Round Robin (q=${timeQuantum})` },
      { key: 'priorityNonPreemptive', name: 'Priority (NP)' },
      { key: 'priorityPreemptive', name: 'Priority (Preemptive)' }
    ];

    const results = algosToRun.map(algo => {
      const res = runAlgorithm(algo.key, processes);
      return {
        key: algo.key,
        name: algo.name,
        avgTAT: res.stats.avgTurnaroundTime,
        avgWT: res.stats.avgWaitingTime,
        avgRT: res.stats.avgResponseTime,
        cpuUtil: res.stats.cpuUtilization
      };
    });

    // Find winners
    // Turnaround: Lowest is best
    const bestTATVal = Math.min(...results.map(r => r.avgTAT));
    // Waiting: Lowest is best
    const bestWTVal = Math.min(...results.map(r => r.avgWT));
    // CPU Util: Highest is best
    const bestUtilVal = Math.max(...results.map(r => r.cpuUtil));

    // Render bar charts dynamically
    renderComparisonChart(chartAvgTat, results, 'avgTAT', bestTATVal, true);
    renderComparisonChart(chartAvgWt, results, 'avgWT', bestWTVal, true);
    renderComparisonChart(chartCpuUtil, results, 'cpuUtil', bestUtilVal, false);

    // Dynamic explanatory OS callout
    const wtWinner = results.find(r => r.avgWT === bestWTVal);
    comparisonWinnerTitle.innerText = `${wtWinner.name} is the optimal algorithm for this workload!`;
    
    let reasoning = `With your current process arrivals and burst profiles, **${wtWinner.name}** achieves the lowest average Waiting Time of **${wtWinner.avgWT}s** and an average Turnaround Time of **${wtWinner.avgTAT}s**. `;
    
    if (wtWinner.key === 'srtf') {
      reasoning += `SRTF succeeds here by immediately prioritizing processes with the shortest remaining burst times, minimizing overall queuing delays but potentially risking CPU starvation for longer processes.`;
    } else if (wtWinner.key === 'rr') {
      reasoning += `Round Robin distributes CPU times slices evenly, which limits process responsiveness variance but increases context-switching overhead.`;
    } else if (wtWinner.key.toLowerCase().includes('priority')) {
      reasoning += `Priority Scheduling guarantees execution order based on your assigned strict business priorities regardless of burst length.`;
    } else if (wtWinner.key === 'sjf') {
      reasoning += `Shortest Job First minimizes queuing times by running smaller jobs to completion, preventing CPU blockage.`;
    } else {
      reasoning += `FCFS processes inputs in strict FIFO order, which avoids scheduling calculation overhead but is highly vulnerable to the convoy effect.`;
    }

    comparisonWinnerExplanation.innerHTML = reasoning;
    comparisonWinnerCard.style.display = 'flex';
    
    // Smooth scroll down to comparison dashboard
    comparisonWinnerCard.scrollIntoView({ behavior: 'smooth' });
  }

  function renderComparisonChart(container, results, key, winnerValue, lowerIsBetter) {
    container.innerHTML = '';
    
    // Find max value in list to scale bars to 100% width
    const values = results.map(r => r[key]);
    const maxVal = Math.max(...values, 1); // Avoid division by 0

    results.forEach(res => {
      const val = res[key];
      // Calculate bar width percentage
      const percent = (val / maxVal) * 100;
      
      const row = document.createElement('div');
      
      const isWinner = val === winnerValue;
      row.className = `chart-row ${isWinner ? 'winner' : ''}`;

      const displayVal = key === 'cpuUtil' ? `${val}%` : `${val}s`;

      row.innerHTML = `
        <div class="chart-row-meta">
          <span class="chart-row-label">${res.name}</span>
          <span class="chart-row-val">${displayVal}</span>
        </div>
        <div class="chart-bar-container">
          <div class="chart-bar-fill" style="width: ${percent}%"></div>
        </div>
      `;
      container.appendChild(row);
    });
  }

  // Run app
  init();
});
