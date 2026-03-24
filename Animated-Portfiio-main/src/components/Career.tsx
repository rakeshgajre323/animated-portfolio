import "./styles/Career.css";

const Career = () => {
  return (
    <div className="career-section section-container">
      <div className="career-container">
        <h2>
          My career <span>&</span>
          <br /> experience
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Secondary Education (10th Class)</h4>
                <h5>Jawahar Navodaya Vidyalaya (JNV), Siddipet</h5>
              </div>
              <h3>Jun 2015 – Mar 2020</h3>
            </div>
            <p>
              Completed secondary education with strong academic foundation. Developed critical thinking and problem-solving skills through rigorous curriculum.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Intermediate (Science - MPC)</h4>
                <h5>Impulse Educational Institution</h5>
              </div>
              <h3>Aug 2020 – May 2022</h3>
            </div>
            <p>
              Completed Intermediate education with focus on Mathematics, Physics, and Chemistry. Achieved strong foundation in scientific concepts and analytical thinking.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>B.Tech in Computer Science and Engineering</h4>
                <h5>Aurora Scientific and Technological Institute, Hyderabad</h5>
              </div>
              <h3>Nov 2022 – May 2026</h3>
            </div>
            <p>
              Pursuing Bachelor of Technology with expertise in full-stack development, system design, and UI/UX engineering. Proficient in modern frameworks and development tools. Actively participating in projects and exploring emerging technologies.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;
