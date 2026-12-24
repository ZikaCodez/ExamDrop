import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ExamEntry } from "@/types/exam";
import type { PdfThemeConfig } from "@/types/export";
import { computeStudyGap } from "@/lib/conflictEngine";

interface TimetablePdfDocumentProps {
  exams: ExamEntry[];
  scheduleTitle: string;
  engineeringRooms: string[];
  config: PdfThemeConfig;
}

export function TimetablePdfDocument({
  exams,
  scheduleTitle,
  engineeringRooms,
  config,
}: TimetablePdfDocumentProps) {
  const isDark = config.theme === "midnight";

  const colors = isDark
    ? {
        pageBg: "#00001A",
        cardBg: "#0B0F33",
        border: "#242C66",
        text: "#DEE3FF",
        muted: "#94A0D6",
        accent: "#818CF8",
        amberBg: "#3B2806",
        amberText: "#FCD34D",
        gapText: "#34D399",
      }
    : {
        pageBg: "#FFFFFF",
        cardBg: "#F8FAFC",
        border: "#CBD5E1",
        text: "#0F172A",
        muted: "#475569",
        accent: "#4F46E5",
        amberBg: "#FEF3C7",
        amberText: "#92400E",
        gapText: "#059669",
      };

  const styles = StyleSheet.create({
    page: {
      backgroundColor: colors.pageBg,
      padding: 28,
      fontFamily: "Helvetica",
      color: colors.text,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      borderBottomWidth: 1.5,
      borderBottomColor: colors.accent,
      paddingBottom: 12,
      marginBottom: 16,
    },
    brand: { fontSize: 18, fontFamily: "Helvetica-Bold", color: colors.accent },
    title: { fontSize: 11, color: colors.muted, marginTop: 3 },
    studentBox: { alignItems: "flex-end" },
    studentName: {
      fontSize: 12,
      fontFamily: "Helvetica-Bold",
      color: colors.text,
    },
    studentId: { fontSize: 9, color: colors.muted, marginTop: 2 },
    tableHeader: {
      flexDirection: "row",
      backgroundColor: colors.cardBg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 6,
      paddingVertical: 8,
      paddingHorizontal: 10,
      marginBottom: 8,
    },
    th: {
      fontSize: 8.5,
      fontFamily: "Helvetica-Bold",
      color: colors.accent,
      textTransform: "uppercase",
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.cardBg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 6,
      paddingVertical: 9,
      paddingHorizontal: 10,
      marginBottom: 5,
    },
    colDate: { width: "19%" },
    colCourse: { width: "43%", paddingRight: 8 },
    colTerm: { width: "8%" },
    colRooms: { width: "30%" },
    dayText: { fontSize: 10, fontFamily: "Helvetica-Bold", color: colors.text },
    timeText: { fontSize: 8.5, color: colors.muted, marginTop: 2 },
    courseCode: {
      fontSize: 9,
      fontFamily: "Helvetica-Bold",
      color: colors.accent,
    },
    courseName: { fontSize: 10, color: colors.text, marginTop: 2 },
    noteText: {
      fontSize: 8,
      color: colors.muted,
      marginTop: 2,
      fontStyle: "italic",
    },
    termBadge: {
      fontSize: 9,
      fontFamily: "Helvetica-Bold",
      color: colors.text,
    },
    roomText: { fontSize: 9, color: colors.text, lineHeight: 1.35 },
    engTag: {
      marginTop: 3,
      alignSelf: "flex-start",
      backgroundColor: colors.amberBg,
      color: colors.amberText,
      fontSize: 7.5,
      fontFamily: "Helvetica-Bold",
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 3,
    },
    gapRow: {
      marginBottom: 5,
      paddingLeft: 10,
    },
    gapText: { fontSize: 8, color: colors.gapText },
    footer: {
      position: "absolute",
      bottom: 20,
      left: 28,
      right: 28,
      flexDirection: "row",
      justifyContent: "space-between",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 8,
      fontSize: 8,
      color: colors.muted,
    },
  });

  return (
    <Document
      title={`ExamDrop Timetable — ${config.studentName || scheduleTitle}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>ExamDrop — Personal Exam Timetable</Text>
            <Text style={styles.title}>
              {scheduleTitle} · {exams.length} Exams (Cairo Time)
            </Text>
          </View>
          {(config.studentName || config.studentId) && (
            <View style={styles.studentBox}>
              {config.studentName && (
                <Text style={styles.studentName}>{config.studentName}</Text>
              )}
              {config.studentId && (
                <Text style={styles.studentId}>ID: {config.studentId}</Text>
              )}
            </View>
          )}
        </View>

        <View style={styles.tableHeader}>
          <Text style={[styles.th, styles.colDate]}>Date & Time</Text>
          <Text style={[styles.th, styles.colCourse]}>Subject</Text>
          <Text style={[styles.th, styles.colTerm]}>Term</Text>
          <Text style={[styles.th, styles.colRooms]}>Rooms & Building</Text>
        </View>

        {exams.map((exam, index) => {
          const gap =
            config.showStudyGaps && index > 0
              ? computeStudyGap(exams[index - 1], exam)
              : null;

          return (
            <View key={exam.id} wrap={false}>
              {gap && (
                <View style={styles.gapRow}>
                  <Text style={styles.gapText}>↓ {gap.label}</Text>
                </View>
              )}
              <View style={styles.row}>
                <View style={styles.colDate}>
                  <Text style={styles.dayText}>{exam.dayLabel}</Text>
                  <Text style={styles.timeText}>{exam.timeLabel12h}</Text>
                </View>

                <View style={styles.colCourse}>
                  <Text style={styles.courseCode}>
                    {exam.courseCode}
                    {exam.equivalentCode ? ` / ${exam.equivalentCode}` : ""}
                  </Text>
                  <Text style={styles.courseName}>{exam.courseName}</Text>
                  {exam.userNote ? (
                    <Text style={styles.noteText}>Note: {exam.userNote}</Text>
                  ) : null}
                </View>

                <View style={styles.colTerm}>
                  <Text style={styles.termBadge}>T{exam.term}</Text>
                </View>

                <View style={styles.colRooms}>
                  <Text style={styles.roomText}>
                    {config.showRoomCheckboxes ? "[ ] " : ""}
                    {exam.rooms.join(", ") || "TBA"}
                  </Text>
                  {exam.building !== "CCIT" && (
                    <Text style={styles.engTag}>
                      {exam.building === "Engineering"
                        ? "ENGINEERING BUILDING"
                        : "CCIT + ENGINEERING"}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          );
        })}

        <View style={styles.footer} fixed>
          <Text>
            {engineeringRooms.length > 0
              ? `Rooms ${engineeringRooms.join(", ")} are in the College of Engineering Building.`
              : "Check the original schedule for Engineering Building room notes."}
          </Text>
          <Text>Generated by ExamDrop · Developed by Zika</Text>
        </View>
      </Page>
    </Document>
  );
}
