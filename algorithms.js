/**
 * Process Scheduling Simulator Algorithms Engine
 * 
 * Each algorithm takes:
 *   - processes: Array of { id, arrivalTime, burstTime, priority }
 *   - options: Object containing:
 *       - timeQuantum: Number (required for Round Robin)
 *       - priorityMode: 'low-is-high' (default, e.g. 1 is highest priority) or 'high-is-high' (e.g. 10 is highest priority)
 * 
 * Each algorithm returns:
 *   - timeline: Array of { id, start, end } representing CPU utilization blocks.
 *               If CPU is idle, id is 'IDLE'.
 *   - completedProcesses: Array of processes with calculated metrics:
 *       - completionTime (CT)
 *       - turnaroundTime (TAT = CT - AT)
 *       - waitingTime (WT = TAT - BT)
 *       - responseTime (RT = First Start - AT)
 *   - stats: Object with average statistics:
 *       - avgTurnaroundTime
 *       - avgWaitingTime
 *       - avgResponseTime
 *       - cpuUtilization (percentage)
 */

const SchedulingAlgorithms = {
  // Helper to clone process list
  cloneProcesses(processes) {
    return processes.map(p => ({
      id: p.id,
      arrivalTime: Number(p.arrivalTime),
      burstTime: Number(p.burstTime),
      remainingTime: Number(p.burstTime),
      priority: Number(p.priority),
      firstStart: -1,
      completionTime: -1
    }));
  },

  // Helper to calculate statistics
  calculateStats(completedProcesses, timeline, totalTime) {
    if (completedProcesses.length === 0) {
      return { avgTurnaroundTime: 0, avgWaitingTime: 0, avgResponseTime: 0, cpuUtilization: 0 };
    }

    let totalTAT = 0;
    let totalWT = 0;
    let totalRT = 0;

    completedProcesses.forEach(p => {
      p.turnaroundTime = p.completionTime - p.arrivalTime;
      p.waitingTime = p.turnaroundTime - p.burstTime;
      p.responseTime = p.firstStart - p.arrivalTime;

      // Sanitization: times cannot be negative
      if (p.waitingTime < 0) p.waitingTime = 0;
      if (p.responseTime < 0) p.responseTime = 0;

      totalTAT += p.turnaroundTime;
      totalWT += p.waitingTime;
      totalRT += p.responseTime;
    });

    // Calculate CPU utilization
    let busyTime = 0;
    timeline.forEach(block => {
      if (block.id !== 'IDLE') {
        busyTime += (block.end - block.start);
      }
    });

    const cpuUtilization = totalTime > 0 ? (busyTime / totalTime) * 100 : 0;

    return {
      timeline: timeline,
      completedProcesses: completedProcesses.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })),
      stats: {
        avgTurnaroundTime: Number((totalTAT / completedProcesses.length).toFixed(2)),
        avgWaitingTime: Number((totalWT / completedProcesses.length).toFixed(2)),
        avgResponseTime: Number((totalRT / completedProcesses.length).toFixed(2)),
        cpuUtilization: Number(cpuUtilization.toFixed(2))
      }
    };
  },

  // 1. First-Come, First-Served (FCFS)
  fcfs(processes) {
    const list = this.cloneProcesses(processes);
    // Sort primarily by arrival time, secondarily by ID (lexicographical/numerical)
    list.sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    });

    const timeline = [];
    const completed = [];
    let currentTime = 0;

    list.forEach(p => {
      if (currentTime < p.arrivalTime) {
        // CPU is idle
        timeline.push({ id: 'IDLE', start: currentTime, end: p.arrivalTime });
        currentTime = p.arrivalTime;
      }

      p.firstStart = currentTime;
      const start = currentTime;
      currentTime += p.burstTime;
      p.completionTime = currentTime;
      
      timeline.push({ id: p.id, start, end: currentTime });
      completed.push(p);
    });

    return this.calculateStats(completed, timeline, currentTime);
  },

  // 2. Shortest Job First (SJF) - Non-Preemptive
  sjf(processes) {
    const list = this.cloneProcesses(processes);
    const timeline = [];
    const completed = [];
    let currentTime = 0;
    const n = list.length;

    while (completed.length < n) {
      // Find processes that have arrived and are not completed
      const readyQueue = list.filter(p => p.arrivalTime <= currentTime && p.completionTime === -1);

      if (readyQueue.length === 0) {
        // No processes arrived yet, jump to the next arrival time
        const nextArrivals = list.filter(p => p.completionTime === -1);
        if (nextArrivals.length === 0) break;
        
        const nextTime = Math.min(...nextArrivals.map(p => p.arrivalTime));
        timeline.push({ id: 'IDLE', start: currentTime, end: nextTime });
        currentTime = nextTime;
        continue;
      }

      // Sort by burst time, then lexicographically by ID
      readyQueue.sort((a, b) => {
        if (a.burstTime !== b.burstTime) {
          return a.burstTime - b.burstTime;
        }
        return a.id.localeCompare(b.id, undefined, { numeric: true });
      });

      const nextJob = readyQueue[0];
      nextJob.firstStart = currentTime;
      const start = currentTime;
      currentTime += nextJob.burstTime;
      nextJob.completionTime = currentTime;

      timeline.push({ id: nextJob.id, start, end: currentTime });
      completed.push(nextJob);
    }

    return this.calculateStats(completed, timeline, currentTime);
  },

  // 3. Shortest Remaining Time First (SRTF) - Preemptive SJF
  srtf(processes) {
    const list = this.cloneProcesses(processes);
    const timeline = [];
    const completed = [];
    let currentTime = 0;
    const n = list.length;
    let lastActiveId = null;
    let blockStart = 0;

    while (completed.length < n) {
      const readyQueue = list.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0);

      if (readyQueue.length === 0) {
        // Finish any ongoing block before going idle
        if (lastActiveId !== null) {
          timeline.push({ id: lastActiveId, start: blockStart, end: currentTime });
          lastActiveId = null;
        }

        const nextArrivals = list.filter(p => p.remainingTime > 0);
        if (nextArrivals.length === 0) break;

        const nextTime = Math.min(...nextArrivals.map(p => p.arrivalTime));
        timeline.push({ id: 'IDLE', start: currentTime, end: nextTime });
        currentTime = nextTime;
        continue;
      }

      // Sort by remaining time, then arrival time, then ID
      readyQueue.sort((a, b) => {
        if (a.remainingTime !== b.remainingTime) {
          return a.remainingTime - b.remainingTime;
        }
        if (a.arrivalTime !== b.arrivalTime) {
          return a.arrivalTime - b.arrivalTime;
        }
        return a.id.localeCompare(b.id, undefined, { numeric: true });
      });

      const currentJob = readyQueue[0];

      // Record first start time
      if (currentJob.firstStart === -1) {
        currentJob.firstStart = currentTime;
      }

      // If switching processes
      if (lastActiveId !== currentJob.id) {
        if (lastActiveId !== null) {
          timeline.push({ id: lastActiveId, start: blockStart, end: currentTime });
        }
        lastActiveId = currentJob.id;
        blockStart = currentTime;
      }

      // Execute for 1 unit of time
      currentJob.remainingTime -= 1;
      currentTime += 1;

      if (currentJob.remainingTime === 0) {
        currentJob.completionTime = currentTime;
        timeline.push({ id: currentJob.id, start: blockStart, end: currentTime });
        completed.push(currentJob);
        lastActiveId = null;
      }
    }

    return this.calculateStats(completed, timeline, currentTime);
  },

  // 4. Round Robin (RR)
  rr(processes, options = {}) {
    const quantum = Number(options.timeQuantum) || 2;
    const list = this.cloneProcesses(processes);
    const timeline = [];
    const completed = [];
    let currentTime = 0;
    
    // Sort initially by arrival time, then ID
    list.sort((a, b) => {
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    });

    const readyQueue = [];
    const visited = new Set();
    let completedCount = 0;
    const n = list.length;

    // Helper to add newly arrived processes to ready queue
    const enqueueNewArrivals = (time) => {
      list.forEach(p => {
        if (p.arrivalTime <= time && p.remainingTime > 0 && !visited.has(p.id)) {
          readyQueue.push(p);
          visited.add(p.id);
        }
      });
    };

    // Find first arrival
    if (n > 0) {
      const firstArrival = list[0].arrivalTime;
      if (firstArrival > 0) {
        timeline.push({ id: 'IDLE', start: 0, end: firstArrival });
        currentTime = firstArrival;
      }
      enqueueNewArrivals(currentTime);
    }

    while (completedCount < n) {
      if (readyQueue.length === 0) {
        // CPU is idle
        const nextArrivals = list.filter(p => p.remainingTime > 0 && !visited.has(p.id));
        if (nextArrivals.length === 0) break;

        const nextTime = Math.min(...nextArrivals.map(p => p.arrivalTime));
        timeline.push({ id: 'IDLE', start: currentTime, end: nextTime });
        currentTime = nextTime;
        enqueueNewArrivals(currentTime);
        continue;
      }

      const currentJob = readyQueue.shift();

      if (currentJob.firstStart === -1) {
        currentJob.firstStart = currentTime;
      }

      const executionTime = Math.min(currentJob.remainingTime, quantum);
      const start = currentTime;
      
      currentJob.remainingTime -= executionTime;
      currentTime += executionTime;

      timeline.push({ id: currentJob.id, start, end: currentTime });

      // Enqueue newly arrived processes during execution window *first*
      enqueueNewArrivals(currentTime);

      if (currentJob.remainingTime === 0) {
        currentJob.completionTime = currentTime;
        completed.push(currentJob);
        completedCount++;
      } else {
        // Re-enqueue the preempted process *after* new arrivals
        readyQueue.push(currentJob);
      }
    }

    return this.calculateStats(completed, timeline, currentTime);
  },

  // 5. Priority - Non-Preemptive
  priorityNonPreemptive(processes, options = {}) {
    const priorityMode = options.priorityMode || 'low-is-high';
    const list = this.cloneProcesses(processes);
    const timeline = [];
    const completed = [];
    let currentTime = 0;
    const n = list.length;

    // Helper to evaluate priority comparison
    const comparePriority = (a, b) => {
      if (a.priority !== b.priority) {
        if (priorityMode === 'low-is-high') {
          return a.priority - b.priority; // e.g. 1 comes before 5
        } else {
          return b.priority - a.priority; // e.g. 5 comes before 1
        }
      }
      // If priority is equal, standard FIFO based on arrival time, then ID
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    };

    while (completed.length < n) {
      const readyQueue = list.filter(p => p.arrivalTime <= currentTime && p.completionTime === -1);

      if (readyQueue.length === 0) {
        const nextArrivals = list.filter(p => p.completionTime === -1);
        if (nextArrivals.length === 0) break;

        const nextTime = Math.min(...nextArrivals.map(p => p.arrivalTime));
        timeline.push({ id: 'IDLE', start: currentTime, end: nextTime });
        currentTime = nextTime;
        continue;
      }

      readyQueue.sort(comparePriority);

      const nextJob = readyQueue[0];
      nextJob.firstStart = currentTime;
      const start = currentTime;
      currentTime += nextJob.burstTime;
      nextJob.completionTime = currentTime;

      timeline.push({ id: nextJob.id, start, end: currentTime });
      completed.push(nextJob);
    }

    return this.calculateStats(completed, timeline, currentTime);
  },

  // 6. Priority - Preemptive
  priorityPreemptive(processes, options = {}) {
    const priorityMode = options.priorityMode || 'low-is-high';
    const list = this.cloneProcesses(processes);
    const timeline = [];
    const completed = [];
    let currentTime = 0;
    const n = list.length;
    let lastActiveId = null;
    let blockStart = 0;

    // Helper to evaluate priority comparison
    const comparePriority = (a, b) => {
      if (a.priority !== b.priority) {
        if (priorityMode === 'low-is-high') {
          return a.priority - b.priority; // Lower number represents higher priority
        } else {
          return b.priority - a.priority; // Higher number represents higher priority
        }
      }
      // If priority is equal, select the one that arrived earlier, then ID
      if (a.arrivalTime !== b.arrivalTime) {
        return a.arrivalTime - b.arrivalTime;
      }
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    };

    while (completed.length < n) {
      const readyQueue = list.filter(p => p.arrivalTime <= currentTime && p.remainingTime > 0);

      if (readyQueue.length === 0) {
        // Finish any ongoing block before idle
        if (lastActiveId !== null) {
          timeline.push({ id: lastActiveId, start: blockStart, end: currentTime });
          lastActiveId = null;
        }

        const nextArrivals = list.filter(p => p.remainingTime > 0);
        if (nextArrivals.length === 0) break;

        const nextTime = Math.min(...nextArrivals.map(p => p.arrivalTime));
        timeline.push({ id: 'IDLE', start: currentTime, end: nextTime });
        currentTime = nextTime;
        continue;
      }

      readyQueue.sort(comparePriority);

      const currentJob = readyQueue[0];

      if (currentJob.firstStart === -1) {
        currentJob.firstStart = currentTime;
      }

      // If switching processes
      if (lastActiveId !== currentJob.id) {
        if (lastActiveId !== null) {
          timeline.push({ id: lastActiveId, start: blockStart, end: currentTime });
        }
        lastActiveId = currentJob.id;
        blockStart = currentTime;
      }

      currentJob.remainingTime -= 1;
      currentTime += 1;

      if (currentJob.remainingTime === 0) {
        currentJob.completionTime = currentTime;
        timeline.push({ id: currentJob.id, start: blockStart, end: currentTime });
        completed.push(currentJob);
        lastActiveId = null;
      }
    }

    return this.calculateStats(completed, timeline, currentTime);
  }
};

// Export engine for browser script loading compatibility
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SchedulingAlgorithms;
} else {
  window.SchedulingAlgorithms = SchedulingAlgorithms;
}
