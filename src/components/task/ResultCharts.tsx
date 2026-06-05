import React from 'react';
import { motion } from 'framer-motion';
import { CalculationResults, TaskStatus } from '@/types';
import { cn } from '@/lib/utils';
import { PhononDispersionChart, DOSChart, ThermodynamicChart } from '../charts';
import ThermodynamicTable from './ThermodynamicTable';

interface ResultChartsProps {
  results?: CalculationResults;
  status: TaskStatus;
  className?: string;
}

const isCalculating = (status: TaskStatus) => {
  return [
    TaskStatus.STRUCTURE_VALIDATING,
    TaskStatus.SUPERCELL_GENERATING,
    TaskStatus.FORCE_CONSTANT_CALCULATING,
    TaskStatus.PHONON_SOLVING,
    TaskStatus.THERMODYNAMIC_INTEGRATING
  ].includes(status);
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: 'easeOut'
    }
  }
};

const ResultCharts: React.FC<ResultChartsProps> = ({ results, status, className }) => {
  const loading = isCalculating(status);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={cn(
        'grid grid-cols-1 lg:grid-cols-2 gap-6',
        className
      )}
    >
      <motion.div variants={itemVariants} className="h-full">
        <PhononDispersionChart
          data={results?.phononDispersion}
          loading={loading}
          height={350}
        />
      </motion.div>

      <motion.div variants={itemVariants} className="h-full">
        <DOSChart
          data={results?.densityOfStates}
          loading={loading}
          height={350}
        />
      </motion.div>

      <motion.div variants={itemVariants} className="h-full">
        <ThermodynamicChart
          data={results?.thermodynamicProperties}
          loading={loading}
          height={350}
        />
      </motion.div>

      <motion.div variants={itemVariants} className="h-full">
        <ThermodynamicTable
          data={results?.thermodynamicProperties}
          loading={loading}
        />
      </motion.div>
    </motion.div>
  );
};

export default ResultCharts;
