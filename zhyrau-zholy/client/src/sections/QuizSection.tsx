import { SectionHead } from '../components/SectionHead';
import { Quiz } from '../components/Quiz';

export function QuizSection() {
  return (
    <section id="test" data-station className="section quiz-section">
      <div className="panel panel-left surface quiz-panel">
        <SectionHead kicker="8 сұрақ · оқулық бойынша" title="Өзіңді тексер" />
        <Quiz />
      </div>
    </section>
  );
}
